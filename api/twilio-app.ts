import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getBaseUrl, getTwilioCredentials, normalizePhone } from './twilio-utils';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).type('text/xml').send('<Response/>');
  }

  const rawTo = String(req.body?.to || req.body?.To || req.body?.destination || '');
  const phone = normalizePhone(rawTo);
  const { fromNumber, accountSid, authToken } = getTwilioCredentials();

  if (!phone || !fromNumber || !accountSid || !authToken) {
    return res.status(400).type('text/xml').send('<Response><Say>Unable to place the call.</Say></Response>');
  }

  const callback = `${getBaseUrl(req)}/api/twilio-transcription`;
  // Two-way audio bridge between the browser (Twilio Client) and the destination phone.
  // Greetings are intentionally omitted; recording is enabled for post-call AI transcription.
  const twiml = `<Response>
    <Dial callerId="${fromNumber}" answerOnBridge="true" record="true" recordingStatusCallback="${callback}" recordingStatusCallbackEvent="completed">
      ${phone}
    </Dial>
  </Response>`;

  return res.status(200).type('text/xml').send(twiml);
}
