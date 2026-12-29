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
  // Split into readable chunks for the UI.
  const parts = cleaned.match(/[^.!?]+[.!?]?/g)?.map((p) => p.trim()).filter(Boolean) || [cleaned];
  const chunks: string[] = [];
  let current = '';
  for (const part of parts) {
    const next = current ? `${current} ${part}` : part;
    if (next.length > 180 && current) {
      chunks.push(current);
      current = part;
    } else {
      current = next;
    }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 60).map((chunk, index) => {
    const seconds = index * 8;
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return {
      id: `tx-${index}-${chunk.slice(0, 12).replace(/\W+/g, '')}`,
      speaker: index % 2 === 0 ? 'Contact' : 'Assistify AI',
      text: chunk,
      timestamp: `${mm}:${ss}`,
    };
  });
}

async function transcribeWithGroq(audio: Buffer, fileName: string, apiKey: string): Promise<string | null> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: 'audio/mpeg' }), fileName);
  form.append('model', 'whisper-large-v3-turbo');
  form.append('response_format', 'json');
  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { text?: string };
  return data.text?.trim() || null;
}

async function transcribeWithOpenAI(audio: Buffer, fileName: string, apiKey: string): Promise<string | null> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: 'audio/mpeg' }), fileName);
  form.append('model', 'whisper-1');
  form.append('response_format', 'json');
  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { text?: string };
  return data.text?.trim() || null;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'POST') {
    // Twilio recording/status callbacks land here. We don't need to store them.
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
    // First, see if Twilio has native transcriptions (legacy/voice intelligence paths).
    const callTx = await fetchJson<{ transcriptions?: Array<{ sid: string; transcription_text?: string; duration?: string }> }>(
      `${base}/Calls/${callSid}/Transcriptions.json?PageSize=50`
    );
    const nativeLines = (callTx?.transcriptions || [])
      .filter((item) => item.transcription_text?.trim())
      .map((item, index) => {
        const seconds = Number(item.duration) || index * 8;
        return {
          id: item.sid,
          speaker: index % 2 === 0 ? ('Contact' as const) : ('Assistify AI' as const),
          text: String(item.transcription_text || '').trim(),
          timestamp: `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`,
        };
      });
    if (nativeLines.length) return res.status(200).json({ simulated: false, lines: nativeLines });

    // Otherwise, use call recording + Whisper transcription (if configured).
    const recordings = await fetchJson<{ recordings?: Array<{ sid: string; status?: string; duration?: string }> }>(
      `${base}/Calls/${callSid}/Recordings.json?PageSize=20`
    );
    const recording = (recordings?.recordings || []).find((r) => r.sid);
    if (!recording) {
      return res.status(200).json({ simulated: false, lines: [], pending: true, reason: 'recording-not-ready' });
    }

    if (!openaiKey && !groqKey) {
      return res.status(200).json({
        simulated: false,
        lines: [],
        pending: false,
        reason: 'no-transcription-provider',
        message: 'Call recording is available, but no transcription provider is configured. Set GROQ_API_KEY or OPENAI_API_KEY in Vercel.',
      });
    }

    // Twilio recording may take a moment to be downloadable.
    let audio: Buffer | null = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const mediaUrl = `${base}/Recordings/${recording.sid}.mp3`;
      const mediaRes = await fetch(mediaUrl, { headers: { Authorization: auth }, redirect: 'follow' });
      if (mediaRes.ok) {
        const arr = await mediaRes.arrayBuffer();
        if (arr.byteLength > 1024) {
          audio = Buffer.from(arr);
          break;
        }
      }
      await sleep(1500);
    }

    if (!audio) {
      return res.status(200).json({ simulated: false, lines: [], pending: true, reason: 'recording-not-downloadable' });
    }

    let text: string | null = null;
    if (groqKey) text = await transcribeWithGroq(audio, `${recording.sid}.mp3`, groqKey);
    if (!text && openaiKey) text = await transcribeWithOpenAI(audio, `${recording.sid}.mp3`, openaiKey);

    if (!text) {
      return res.status(200).json({ simulated: false, lines: [], pending: false, reason: 'transcription-failed' });
    }

    return res.status(200).json({ simulated: false, lines: toLines(text), transcriptText: text });
  } catch (error) {
    return res.status(200).json({
      lines: [],
      error: error instanceof Error ? error.message : 'Unable to fetch transcription.',
    });
  }
}
