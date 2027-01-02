import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getBaseUrl, getTwilioCredentials, normalizePhone, twilioAuthHeader } from './twilio-utils.js';

export const config = { runtime: 'nodejs' };

interface CallPayload {
  to?: string;
  contactName?: string;
  organization?: string;
  advisorName?: string;
}

// Reserved for a future greeting prompt; disabled while calls use direct two-way audio.
const ENABLE_GREETINGS = false;
const buildGreeting = (name?: string) =>
  `Hello ${name || 'there'}, this is an advisor from Assistify calling about senior care support.`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, contactName } = (req.body || {}) as CallPayload;
  const phone = to ? normalizePhone(to) : null;
  if (!phone) {
    return res.status(400).json({ error: 'Enter a valid mobile or landline number (e.g. +639123456789).' });
  }

  const { accountSid, authToken, fromNumber } = getTwilioCredentials();
  if (!accountSid || !authToken || !fromNumber) {
    return res.status(200).json({
      simulated: true,
      to: phone,
      message: 'Twilio credentials are not configured; running in demo simulation mode.',
    });
  }

  const baseUrl = getBaseUrl(req);
  const greeting = ENABLE_GREETINGS
    ? `<Say voice="Polly.Joanna">${buildGreeting(contactName)}</Say>`
    : '';
  const twiml = `<Response>${greeting}<Dial callerId="${fromNumber}" answerOnBridge="true" record="true" recordingStatusCallback="${baseUrl}/api/twilio-transcription" recordingStatusCallbackEvent="completed">${phone}</Dial></Response>`;

  const form = new URLSearchParams({
    From: fromNumber,
    To: phone,
    Twiml: twiml,
    StatusCallback: `${baseUrl}/api/twilio-transcription`,
    StatusCallbackEvent: 'initiated ringing in-progress completed',
  });

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`,
      {
        method: 'POST',
        headers: {
          Authorization: twilioAuthHeader(accountSid, authToken),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      }
    );

    const data = (await response.json()) as { sid?: string; status?: string; message?: string; code?: number };
    if (!response.ok || !data.sid) {
      return res.status(502).json({ error: data.message || 'Twilio could not place the call.', twilioCode: data.code });
    }
    return res.status(200).json({ simulated: false, callSid: data.sid, status: data.status, to: phone });
  } catch (error) {
    return res.status(502).json({ error: error instanceof Error ? error.message : 'Failed to reach Twilio.' });
  }
}
