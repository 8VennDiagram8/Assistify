import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getTwilioCredentials, twilioAuthHeader } from './twilio-utils';

interface TwilioTranscription {
  sid: string;
  transcription_text?: string | null;
  duration?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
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

  const { accountSid, authToken } = getTwilioCredentials();
  if (!accountSid || !authToken) {
    return res.status(200).json({ simulated: true, lines: [] });
  }

  const auth = twilioAuthHeader(accountSid, authToken);
  const base = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}`;

  const fetchJson = async <T>(url: string): Promise<T | null> => {
    try {
      const response = await fetch(url, { headers: { Authorization: auth } });
      if (!response.ok) return null;
      return (await response.json()) as T;
    } catch {
      return null;
    }
  };

  try {
    const toLine = (item: TwilioTranscription) => {
      const seconds = Number(item.duration) || 0;
      return {
        id: item.sid,
        speaker: 'Contact' as const,
        text: String(item.transcription_text || '').trim(),
        timestamp: `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`,
      };
    };

    const callData = await fetchJson<{ transcriptions?: TwilioTranscription[] }>(
      `${base}/Calls/${callSid}/Transcriptions.json?PageSize=50`
    );
    const lines = (callData?.transcriptions || [])
      .filter((item) => Boolean(item.transcription_text?.trim()))
      .map(toLine);

    const seen = new Set(lines.map((line) => line.id));
    const recordings = await fetchJson<{ recordings?: Array<{ sid: string }> }>(
      `${base}/Calls/${callSid}/Recordings.json?PageSize=50`
    );
    for (const recording of recordings?.recordings || []) {
      const recData = await fetchJson<{ transcriptions?: TwilioTranscription[] }>(
        `${base}/Recordings/${recording.sid}/Transcriptions.json?PageSize=50`
      );
      for (const item of recData?.transcriptions || []) {
        if (item.transcription_text?.trim() && !seen.has(item.sid)) {
          seen.add(item.sid);
          lines.push(toLine(item));
        }
      }
    }

    return res.status(200).json({ simulated: false, lines });
  } catch (error) {
    return res.status(200).json({
      lines: [],
      error: error instanceof Error ? error.message : 'Unable to fetch transcription.',
    });
  }
}
