export const config = { runtime: 'nodejs' };

type VercelReq = { method?: string; query?: Record<string, string | string[] | undefined>; body?: any; headers?: Record<string, string | string[] | undefined> };
type VercelRes = { status: (code: number) => VercelRes; json: (body: unknown) => void; send: (body: string) => void; setHeader: (name: string, value: string) => void; type: (value: string) => VercelRes };

function getCreds() {
  return {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    geminiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_TRANSCRIBE_MODEL || 'gemini-transcribe-1',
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
  const cleaned = String(text || '').replace(/\r/g, '').trim();
  if (!cleaned) return [];

  // If Gemini returned labeled lines, keep them.
  const labeled: Array<{ speaker: 'Contact' | 'Assistify AI'; text: string }> = [];
  for (const raw of cleaned.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(Speaker\s*\d+|Contact|Caller|Customer|Agent|Advisor|Assistify\s*AI|Assistify)\s*[:\-]\s*(.+)$/i);
    if (m) {
      const who = m[1].toLowerCase();
      const speaker = /(agent|advisor|assistify)/i.test(who) ? 'Assistify AI' : 'Contact';
      labeled.push({ speaker, text: m[2].trim() });
    }
  }
  const source = labeled.length ? labeled : cleaned.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]?/g)?.map((p) => ({ speaker: 'Contact' as const, text: p.trim() })).filter((p) => p.text) || [{ speaker: 'Contact' as const, text: cleaned }];

  const chunks: Array<{ speaker: 'Contact' | 'Assistify AI'; text: string }> = [];
  for (const item of source) {
    let current = '';
    for (const part of item.text.split(/(?<=[.!?])\s+/)) {
      const next = current ? `${current} ${part}` : part;
      if (next.length > 180 && current) { chunks.push({ speaker: item.speaker, text: current }); current = part; }
      else current = next;
    }
    if (current) chunks.push({ speaker: item.speaker, text: current });
  }

  return chunks.slice(0, 100).map((chunk, index) => {
    const seconds = index * 8;
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return { id: `tx-${index}-${chunk.text.slice(0, 12).replace(/\W+/g, '') || index}`, speaker: chunk.speaker, text: chunk.text, timestamp: `${mm}:${ss}` };
  });
}

async function downloadRecording(accountSid: string, auth: string, recordingSid: string): Promise<{ audio: Buffer | null; detail?: string }> {
  const base = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}`;
  const mediaUrl = `${base}/Recordings/${recordingSid}.mp3`;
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
  const second = await fetch(mediaUrl, { headers: { Authorization: auth }, redirect: 'follow' });
  if (second.ok) {
    const arr = await second.arrayBuffer();
    if (arr.byteLength > 1024) return { audio: Buffer.from(arr) };
    return { audio: null, detail: `recording-too-small:${arr.byteLength}` };
  }
  return { audio: null, detail: `recording-http-${first.status}/${second.status}` };
}

async function transcribeWithGemini(audio: Buffer, apiKey: string, model: string): Promise<{ text: string | null; detail?: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text:
              'Transcribe this phone call audio accurately. Return plain text only. ' +
              'If you can identify speakers, label each line as "Contact:" or "Advisor:" on its own line. ' +
              'Do not add summaries, headings, or timestamps.',
          },
          {
            inline_data: {
              mime_type: 'audio/mpeg',
              data: audio.toString('base64'),
            },
          },
        ],
      },
    ],
    generationConfig: { temperature: 0.1 },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const bodyText = await response.text();
  if (!response.ok) return { text: null, detail: `gemini-${response.status}:${bodyText.slice(0, 220)}` };

  try {
    const data = JSON.parse(bodyText) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      promptFeedback?: { blockReason?: string };
    };
    const text = (data.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || '')
      .join('\n')
      .trim();
    if (text) return { text };
    const block = data.promptFeedback?.blockReason;
    return { text: null, detail: block ? `gemini-blocked:${block}` : 'gemini-empty-response' };
  } catch {
    return { text: null, detail: 'gemini-invalid-json' };
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'POST') {
    // Twilio recordingStatusCallback webhook. We don't need to persist server-side;
    // the frontend polls GET after the call and we transcribe on demand.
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

  const { accountSid, authToken, geminiKey, geminiModel } = getCreds();
  if (!accountSid || !authToken) {
    return res.status(200).json({ simulated: true, lines: [] });
  }

  const auth = authHeader(accountSid, authToken);
  const base = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}`;

  try {
    // Find recording for the call (parent, subresource, child legs, then account fallback).
    const findRecording = async () => {
      const direct = await fetchJson<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
        `${base}/Calls/${callSid}/Recordings.json?PageSize=20`
      );
      let rec = (direct?.recordings || [])[0];
      if (rec) return { rec, source: 'parent-recordings' as const };

      const parent = await fetchJson<{ subresource_uris?: { recordings?: string }; status?: string }>(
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

      const accountRecs = await fetchJson<{ recordings?: Array<{ sid: string; status?: string; duration?: string; call_sid?: string }> }>(
        `${base}/Recordings.json?CallSid=${encodeURIComponent(callSid)}&PageSize=20`
      );
      rec = (accountRecs?.recordings || [])[0];
      if (rec) return { rec, source: 'account-recordings' as const };

      return { rec: undefined as undefined, source: 'none' as const, parentStatus: parent?.status, childCount: (children?.calls || []).length };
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

    if (!geminiKey) {
      return res.status(200).json({
        simulated: false,
        lines: [],
        pending: false,
        reason: 'no-transcription-provider',
        message: 'Call recording exists but GEMINI_API_KEY is not configured.',
        recordingSid: recording.sid,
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

    const result = await transcribeWithGemini(audio, geminiKey, geminiModel);
    if (!result.text) {
      return res.status(200).json({ simulated: false, lines: [], pending: false, reason: 'transcription-failed', detail: result.detail || 'gemini-empty', recordingSid: recording.sid });
    }

    return res.status(200).json({ simulated: false, lines: toLines(result.text), transcriptText: result.text, source: `gemini:${geminiModel}`, recordingSid: recording.sid });
  } catch (error) {
    return res.status(200).json({
      lines: [],
      pending: false,
      reason: 'error',
      error: error instanceof Error ? error.message : 'Unable to fetch transcription.',
    });
  }
}
