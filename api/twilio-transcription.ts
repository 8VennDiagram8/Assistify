export const config = { runtime: 'nodejs' };

type VercelReq = { method?: string; query?: Record<string, string | string[] | undefined>; body?: any; headers?: Record<string, string | string[] | undefined> };
type VercelRes = { status: (code: number) => VercelRes; json: (body: unknown) => void; send: (body: string) => void; setHeader: (name: string, value: string) => void; type: (value: string) => VercelRes };

function getCreds() {
  return {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    geminiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_TRANSCRIBE_MODEL || 'gemini-transcribe-1',
  };
}

function authHeader(accountSid: string, authToken: string) {
  return `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`;
}

async function fetchJson<T>(url: string, auth: string): Promise<T | null> {
  const r = await fetchJsonDebug<T>(url, auth);
  return r.data;
}

async function fetchJsonDebug<T>(url: string, auth: string): Promise<{ data: T | null; status: number; body?: string }> {
  try {
    const response = await fetch(url, { headers: { Authorization: auth } });
    const status = response.status;
    const text = await response.text();
    if (!response.ok) return { data: null, status, body: text.slice(0, 300) };
    try { return { data: JSON.parse(text) as T, status }; } catch { return { data: null, status, body: text.slice(0, 300) }; }
  } catch (error) {
    return { data: null, status: 0, body: error instanceof Error ? error.message : String(error) };
  }
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function toLines(text: string): Array<{ id: string; speaker: 'Contact' | 'Assistify AI'; text: string; timestamp: string }> {
  const cleaned = String(text || '').replace(/\r/g, '').trim();
  if (!cleaned) return [];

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
  const source = labeled.length
    ? labeled
    : cleaned.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]?/g)?.map((p) => ({ speaker: 'Contact' as const, text: p.trim() })).filter((p) => p.text)
      || [{ speaker: 'Contact' as const, text: cleaned }];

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

  return chunks.slice(0, 120).map((chunk, index) => {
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
  try {
    const { GoogleGenAI, createUserContent, createPartFromUri } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });

    // Upload the recording file to Gemini Files API, then transcribe.
    const blob = new Blob([new Uint8Array(audio)], { type: 'audio/mp3' });
    let uploaded = await ai.files.upload({
      file: blob,
      config: { mimeType: 'audio/mp3', displayName: 'call-recording.mp3' },
    });

    // Some uploads need processing before they can be used.
    let name = (uploaded as any).name || (uploaded as any).file?.name;
    for (let i = 0; i < 6 && name; i += 1) {
      const state = String((uploaded as any).state || (uploaded as any).file?.state || '').toUpperCase();
      if (!state || state === 'ACTIVE') break;
      if (state === 'FAILED') return { text: null, detail: `gemini-file-${state.toLowerCase()}` };
      await new Promise((resolve) => setTimeout(resolve, 1500));
      uploaded = await (ai.files as any).get({ name });
      name = (uploaded as any).name || (uploaded as any).file?.name || name;
    }

    const uri = (uploaded as any).uri || (uploaded as any).file?.uri;
    const mimeType = (uploaded as any).mimeType || (uploaded as any).file?.mimeType || 'audio/mp3';
    if (!uri) {
      return { text: null, detail: 'gemini-upload-missing-uri' };
    }

    const response = await ai.models.generateContent({
      model,
      contents: createUserContent([
        createPartFromUri(uri, mimeType),
        'Transcribe this phone call audio accurately. If you can identify speakers, label each line as "Contact:" or "Advisor:". Return only the transcript.',
      ]),
    });

    const text = (response as any).text?.trim?.() || '';
    if (text) return { text };
    return { text: null, detail: 'gemini-empty-response' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { text: null, detail: `gemini-error:${message.slice(0, 260)}` };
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

  const { accountSid, authToken, geminiKey, geminiModel } = getCreds();
  if (!accountSid || !authToken) {
    return res.status(200).json({ simulated: true, lines: [] });
  }

  const auth = authHeader(accountSid, authToken);
  const base = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}`;

  try {
    if (req.query?.debug === '1') {
      const call = await fetchJsonDebug<any>(`${base}/Calls/${callSid}.json`, auth);
      const recs = await fetchJsonDebug<any>(`${base}/Calls/${callSid}/Recordings.json?PageSize=20`, auth);
      const children = await fetchJsonDebug<any>(`${base}/Calls.json?ParentCallSid=${encodeURIComponent(callSid)}&PageSize=20`, auth);
      const accountRecs = await fetchJsonDebug<any>(`${base}/Recordings.json?CallSid=${encodeURIComponent(callSid)}&PageSize=20`, auth);
      return res.status(200).json({
        debug: true,
        hasGeminiKey: Boolean(geminiKey),
        model: geminiModel,
        call: { status: call.status, body: call.body, sid: call.data?.sid, callStatus: call.data?.status, parentCallSid: call.data?.parent_call_sid },
        recordings: { status: recs.status, body: recs.body, count: recs.data?.recordings?.length ?? null, first: recs.data?.recordings?.[0]?.sid || null },
        children: { status: children.status, body: children.body, count: children.data?.calls?.length ?? null, first: children.data?.calls?.[0]?.sid || null },
        accountRecordings: { status: accountRecs.status, body: accountRecs.body, count: accountRecs.data?.recordings?.length ?? null, first: accountRecs.data?.recordings?.[0]?.sid || null },
      });
    }
    const findRecording = async () => {
      const dbg: Record<string, unknown> = {};
      const directR = await fetchJsonDebug<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
        `${base}/Calls/${callSid}/Recordings.json?PageSize=20`
      );
      dbg.directStatus = directR.status; dbg.directCount = directR.data?.recordings?.length ?? null;
      let rec = (directR.data?.recordings || [])[0];
      if (rec) return { rec, source: 'parent-recordings' as const, dbg };

      const parentR = await fetchJsonDebug<{ subresource_uris?: { recordings?: string }; status?: string }>(
        `${base}/Calls/${callSid}.json`
      );
      dbg.parentStatusHttp = parentR.status;
      const parent = parentR.data;
      if (parent?.subresource_uris?.recordings) {
        const subR = await fetchJsonDebug<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
          `https://api.twilio.com${parent.subresource_uris.recordings}?PageSize=20`
        );
        dbg.subStatus = subR.status;
        rec = (subR.data?.recordings || [])[0];
        if (rec) return { rec, source: 'parent-subresource' as const, dbg };
      }

      const childrenR = await fetchJsonDebug<{ calls?: Array<{ sid: string; status?: string }> }>(
        `${base}/Calls.json?ParentCallSid=${encodeURIComponent(callSid)}&PageSize=20`
      );
      dbg.childrenStatus = childrenR.status; dbg.childrenCount = childrenR.data?.calls?.length ?? null;
      const children = childrenR.data;
      for (const child of children?.calls || []) {
        const childRecsR = await fetchJsonDebug<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
          `${base}/Calls/${child.sid}/Recordings.json?PageSize=20`
        );
        rec = (childRecsR.data?.recordings || [])[0];
        if (rec) return { rec, source: 'child-recordings' as const, childSid: child.sid, dbg };
      }

      const accountRecsR = await fetchJsonDebug<{ recordings?: Array<{ sid: string; status?: string; duration?: string; call_sid?: string }> }>(
        `${base}/Recordings.json?CallSid=${encodeURIComponent(callSid)}&PageSize=20`
      );
      dbg.accountRecsStatus = accountRecsR.status; dbg.accountRecsCount = accountRecsR.data?.recordings?.length ?? null;
      rec = (accountRecsR.data?.recordings || [])[0];
      if (rec) return { rec, source: 'account-recordings' as const, dbg };

      return { rec: undefined as undefined, source: 'none' as const, parentStatus: parent?.status, childCount: (children?.calls || []).length, dbg };
    };

    let found = await findRecording();
    if (!found.rec) { await sleep(3000); found = await findRecording(); }
    if (!found.rec) { await sleep(4000); found = await findRecording(); }
    let recording = found.rec as { sid: string; status?: string; duration?: string } | undefined;
    if (!recording) {
      // Final fallback: direct lookup (also used as diagnostics).
      const call = await fetchJsonDebug<any>(`${base}/Calls/${callSid}.json`, auth);
      const recs = await fetchJsonDebug<any>(`${base}/Calls/${callSid}/Recordings.json?PageSize=20`, auth);
      const children = await fetchJsonDebug<any>(`${base}/Calls.json?ParentCallSid=${encodeURIComponent(callSid)}&PageSize=20`, auth);
      const accountRecs = await fetchJsonDebug<any>(`${base}/Recordings.json?CallSid=${encodeURIComponent(callSid)}&PageSize=20`, auth);

      recording = recs.data?.recordings?.[0] || accountRecs.data?.recordings?.[0];
      if (!recording) {
        for (const child of children.data?.calls || []) {
          const childRecs = await fetchJsonDebug<any>(`${base}/Calls/${child.sid}/Recordings.json?PageSize=20`, auth);
          recording = childRecs.data?.recordings?.[0];
          if (recording) break;
        }
      }

      if (!recording) {
        return res.status(200).json({
          simulated: false,
          lines: [],
          pending: true,
          reason: 'recording-not-ready',
          detail: `source=${found.source};parentStatus=${found.parentStatus || 'unknown'};childCount=${found.childCount ?? 'unknown'}`,
          debug: {
            hasGeminiKey: Boolean(geminiKey),
            duringLookup: (found as any).dbg || null,
            call: { status: call.status, callStatus: call.data?.status },
            recordings: { status: recs.status, count: recs.data?.recordings?.length ?? null, first: recs.data?.recordings?.[0]?.sid || null },
            children: { status: children.status, count: children.data?.calls?.length ?? null },
            accountRecordings: { status: accountRecs.status, count: accountRecs.data?.recordings?.length ?? null, first: accountRecs.data?.recordings?.[0]?.sid || null },
          },
        });
      }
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
