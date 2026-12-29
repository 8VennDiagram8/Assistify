export const config = { runtime: 'nodejs' };

type VercelReq = { method?: string; query?: Record<string, string | string[] | undefined>; body?: any; headers?: Record<string, string | string[] | undefined> };
type VercelRes = { status: (code: number) => VercelRes; json: (body: unknown) => void; send: (body: string) => void; setHeader: (name: string, value: string) => void; type: (value: string) => VercelRes };

function getCreds() {
  return {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    openaiKey: process.env.OPENAI_API_KEY || '',
    groqKey: process.env.GROQ_API_KEY || '',
  };
}

function authHeader(accountSid: string, authToken: string) {
  return `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`;
}

async function fetchJson<T>(url: string, auth: string): Promise<T | null> {
  try {
    const response = await fetch(url, { headers: { Authorization: auth } });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function toLines(text: string): Array<{ id: string; speaker: 'Contact' | 'Assistify AI'; text: string; timestamp: string }> {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?]+[.!?]?/g)?.map((p) => p.trim()).filter(Boolean) || [cleaned];
  const chunks: string[] = [];
  let current = '';
  for (const part of parts) {
    const next = current ? `${current} ${part}` : part;
    if (next.length > 180 && current) { chunks.push(current); current = part; } else { current = next; }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 80).map((chunk, index) => {
    const seconds = index * 8;
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return { id: `tx-${index}-${chunk.slice(0, 12).replace(/\W+/g, '') || index}`, speaker: (index % 2 === 0 ? 'Contact' : 'Assistify AI') as 'Contact' | 'Assistify AI', text: chunk, timestamp: `${mm}:${ss}` };
  });
}

async function downloadRecording(accountSid: string, auth: string, recordingSid: string): Promise<{ audio: Buffer | null; detail?: string }> {
  const base = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}`;
  const mediaUrl = `${base}/Recordings/${recordingSid}.mp3`;

  // Attempt 1: fetch with auth, follow redirects manually so we don't leak auth to CDN incorrectly.
  const first = await fetch(mediaUrl, { headers: { Authorization: auth }, redirect: 'manual' });
  if (first.status >= 300 && first.status < 400) {
    const location = first.headers.get('location');
    if (location) {
      const cdn = await fetch(location);
      if (cdn.ok) {
        const arr = await cdn.arrayBuffer();
        if (arr.byteLength > 1024) return { audio: Buffer.from(arr) };
        return { audio: null, detail: `recording-too-small:${arr.byteLength}` };
      }
      return { audio: null, detail: `cdn-${cdn.status}` };
    }
  }
  if (first.ok) {
    const arr = await first.arrayBuffer();
    if (arr.byteLength > 1024) return { audio: Buffer.from(arr) };
    return { audio: null, detail: `recording-too-small:${arr.byteLength}` };
  }

  // Attempt 2: direct follow (some runtimes handle this fine).
  const second = await fetch(mediaUrl, { headers: { Authorization: auth }, redirect: 'follow' });
  if (second.ok) {
    const arr = await second.arrayBuffer();
    if (arr.byteLength > 1024) return { audio: Buffer.from(arr) };
    return { audio: null, detail: `recording-too-small:${arr.byteLength}` };
  }

  return { audio: null, detail: `recording-http-${first.status}/${second.status}` };
}

async function transcribeWithGroq(audio: Buffer, fileName: string, apiKey: string): Promise<{ text: string | null; detail?: string }> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: 'audio/mpeg' }), fileName);
  form.append('model', 'whisper-large-v3-turbo');
  form.append('response_format', 'json');
  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  const bodyText = await response.text();
  if (!response.ok) return { text: null, detail: `groq-${response.status}:${bodyText.slice(0, 180)}` };
  try {
    const data = JSON.parse(bodyText) as { text?: string };
    return { text: data.text?.trim() || null };
  } catch {
    return { text: null, detail: 'groq-invalid-json' };
  }
}

async function transcribeWithOpenAI(audio: Buffer, fileName: string, apiKey: string): Promise<{ text: string | null; detail?: string }> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: 'audio/mpeg' }), fileName);
  form.append('model', 'whisper-1');
  form.append('response_format', 'json');
  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  const bodyText = await response.text();
  if (!response.ok) return { text: null, detail: `openai-${response.status}:${bodyText.slice(0, 180)}` };
  try {
    const data = JSON.parse(bodyText) as { text?: string };
    return { text: data.text?.trim() || null };
  } catch {
    return { text: null, detail: 'openai-invalid-json' };
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'POST') {
    res.status(200);
    res.setHeader('Content-Type', 'text/xml; charset=utf-8');
    return res.send('<?xml version="1.0" encoding="UTF-8"?><Response/>');
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const callSid = String(req.query?.callSid || '');
  if (!/^CA[0-9a-fA-F]{32}$/.test(callSid)) {
    return res.status(400).json({ error: 'Invalid callSid' });
  }

  const { accountSid, authToken, openaiKey, groqKey } = getCreds();
  if (!accountSid || !authToken) {
    return res.status(200).json({ simulated: true, lines: [] });
  }

  const auth = authHeader(accountSid, authToken);
  const base = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}`;

  try {
    // Native Twilio transcriptions (rare, but check).
    const callTx = await fetchJson<{ transcriptions?: Array<{ sid: string; transcription_text?: string; duration?: string }> }>(
      `${base}/Calls/${callSid}/Transcriptions.json?PageSize=50`
    );
    const nativeLines = (callTx?.transcriptions || [])
      .filter((item) => item.transcription_text?.trim())
      .map((item, index) => {
        const seconds = Number(item.duration) || index * 8;
        return {
          id: item.sid,
          speaker: (index % 2 === 0 ? 'Contact' : 'Assistify AI') as 'Contact' | 'Assistify AI',
          text: String(item.transcription_text || '').trim(),
          timestamp: `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`,
        };
      });
    if (nativeLines.length) return res.status(200).json({ simulated: false, lines: nativeLines, source: 'twilio-native' });

    // Find recording for the call. For <Dial> recordings, the recording may be on the child call leg.
    const findRecording = async () => {
      const direct = await fetchJson<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
        `${base}/Calls/${callSid}/Recordings.json?PageSize=20`
      );
      let rec = (direct?.recordings || [])[0];
      if (rec) return { rec, source: 'parent-recordings' as const };

      const parent = await fetchJson<{ subresource_uris?: { recordings?: string; calls?: string }; status?: string }>(
        `${base}/Calls/${callSid}.json`
      );
      if (parent?.subresource_uris?.recordings) {
        const sub = await fetchJson<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
          `https://api.twilio.com${parent.subresource_uris.recordings}?PageSize=20`
        );
        rec = (sub?.recordings || [])[0];
        if (rec) return { rec, source: 'parent-subresource' as const };
      }

      const children = await fetchJson<{ calls?: Array<{ sid: string; status?: string }> }>(
        `${base}/Calls.json?ParentCallSid=${encodeURIComponent(callSid)}&PageSize=20`
      );
      for (const child of children?.calls || []) {
        const childRecs = await fetchJson<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
          `${base}/Calls/${child.sid}/Recordings.json?PageSize=20`
        );
        rec = (childRecs?.recordings || [])[0];
        if (rec) return { rec, source: 'child-recordings' as const, childSid: child.sid };
      }

      // Fallback: account recordings filtered by call sid.
      const accountRecs = await fetchJson<{ recordings?: Array<{ sid: string; status?: string; duration?: string; call_sid?: string }> }>(
        `${base}/Recordings.json?CallSid=${encodeURIComponent(callSid)}&PageSize=20`
      );
      rec = (accountRecs?.recordings || [])[0];
      if (rec) return { rec, source: 'account-recordings' as const };

      return { rec: undefined, source: 'none' as const, parentStatus: parent?.status, childCount: (children?.calls || []).length };
    };

    let found = await findRecording();
    if (!found.rec) { await sleep(3000); found = await findRecording(); }
    if (!found.rec) { await sleep(4000); found = await findRecording(); }
    const recording = found.rec;
    if (!recording) {
      return res.status(200).json({
        simulated: false,
        lines: [],
        pending: true,
        reason: 'recording-not-ready',
        detail: `source=${found.source};parentStatus=${found.parentStatus || 'unknown'};childCount=${found.childCount ?? 'unknown'}`,
      });
    }

    if (!openaiKey && !groqKey) {
      return res.status(200).json({
        simulated: false,
        lines: [],
        pending: false,
        reason: 'no-transcription-provider',
        message: 'Call recording exists but no GROQ_API_KEY or OPENAI_API_KEY is configured.',
      });
    }

    // Download recording (retry; Twilio may still be processing it).
    let audio: Buffer | null = null;
    let downloadDetail = '';
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const result = await downloadRecording(accountSid, auth, recording.sid);
      if (result.audio) { audio = result.audio; break; }
      downloadDetail = result.detail || downloadDetail;
      await sleep(2000);
    }
    if (!audio) {
      return res.status(200).json({ simulated: false, lines: [], pending: true, reason: 'recording-not-downloadable', detail: downloadDetail, recordingSid: recording.sid });
    }

    let text: string | null = null;
    let detail = '';
    if (groqKey) {
      const r = await transcribeWithGroq(audio, `${recording.sid}.mp3`, groqKey);
      text = r.text;
      detail = r.detail || '';
    }
    if (!text && openaiKey) {
      const r = await transcribeWithOpenAI(audio, `${recording.sid}.mp3`, openaiKey);
      text = r.text;
      detail = detail || r.detail || '';
    }

    if (!text) {
      return res.status(200).json({ simulated: false, lines: [], pending: false, reason: 'transcription-failed', detail });
    }

    return res.status(200).json({ simulated: false, lines: toLines(text), transcriptText: text, source: groqKey ? 'groq' : 'openai' });
  } catch (error) {
    return res.status(200).json({
      lines: [],
      pending: false,
      reason: 'error',
      error: error instanceof Error ? error.message : 'Unable to fetch transcription.',
    });
  }
}
