import type { VercelRequest, VercelResponse } from '@vercel/node';

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;

interface TwilioTranscription {
  sid: string;
  transcription_text?: string | null;
  duration?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Twilio webhook callback (transcription / status) — acknowledge so Twilio continues the call.
  if (req.method === 'POST') {
    return res.status(200).type('text/xml').send('<Response/>');
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const callSid = String(req.query.callSid || '');
  if (!/^CA[0-9a-fA-F]{32}$/.test(callSid)) {
    return res.status(400).json({ error: 'Invalid callSid' });
  }

  if (!ACCOUNT_SID || !AUTH_TOKEN) {
    return res.status(200).json({ simulated: true, lines: [] });
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${ACCOUNT_SID}/Calls/${callSid}/Transcriptions.json?PageSize=50`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${ACCOUNT_SID}:${AUTH_TOKEN}`).toString('base64')}`,
      },
    });

    if (!response.ok) {
      return res.status(200).json({ lines: [], error: 'Transcriptions not ready yet.' });
    }

    const data = (await response.json()) as { transcriptions?: TwilioTranscription[] };
    const lines = (data.transcriptions || [])
      .filter((item) => Boolean(item.transcription_text?.trim()))
      .map((item) => ({
        id: item.sid,
        speaker: 'Contact' as const,
        text: String(item.transcription_text).trim(),
        timestamp: item.duration ? `${String(Math.floor(Number(item.duration) / 60)).padStart(2, '0')}:${String(Number(item.duration) % 60).padStart(2, '0')}` : '',
      }));

    return res.status(200).json({ simulated: false, lines });
  } catch (error) {
    return res.status(200).json({
      lines: [],
      error: error instanceof Error ? error.message : 'Unable to fetch transcription.',
    });
  }
}
