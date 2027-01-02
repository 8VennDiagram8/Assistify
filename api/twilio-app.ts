import type { VercelRequest, VercelResponse } from '@vercel/node';
import { buildIncomingTwiml, escapeXml, readWebhookField } from './twilio-config.js';
import { getBaseUrl, normalizePhone } from './twilio-utils.js';

export const config = { runtime: 'nodejs' };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const baseUrl = getBaseUrl(req);
    const from = readWebhookField(req, 'From');
    const customTo = readWebhookField(req, 'to') || readWebhookField(req, 'destination');
    const standardTo = readWebhookField(req, 'To');

    // Outbound calls from the browser Twilio Voice SDK always have From = "client:..."
    // or pass a custom "to" parameter from device.connect({ params: { to } }).
    const isBrowserOutbound = from.startsWith('client:') || Boolean(customTo);

    if (!isBrowserOutbound) {
      // If the Twilio Phone Number's Voice Webhook points to this TwiML App URL,
      // automatically route the inbound mobile/PSTN call to the registered web client.
      const twiml = buildIncomingTwiml(req, baseUrl);
      res.status(200);
      res.setHeader('Content-Type', 'text/xml; charset=utf-8');
      return res.send(twiml);
    }

    const phone = normalizePhone(customTo || standardTo);
    const fromNumber = process.env.TWILIO_PHONE_NUMBER || '';

    if (!phone || !fromNumber) {
      res.status(200);
      res.setHeader('Content-Type', 'text/xml; charset=utf-8');
      return res.send('<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>');
    }

    const callback = `${baseUrl}/api/twilio-transcription`;
    const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Dial callerId="${escapeXml(fromNumber)}" answerOnBridge="true" record="true" recordingStatusCallback="${escapeXml(callback)}" recordingStatusCallbackEvent="completed"><Number>${escapeXml(phone)}</Number></Dial></Response>`;

    res.status(200);
    res.setHeader('Content-Type', 'text/xml; charset=utf-8');
    return res.send(twiml);
  } catch (error) {
    console.error('twilio-app error', error);
    res.status(200);
    res.setHeader('Content-Type', 'text/xml; charset=utf-8');
    return res.send('<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>');
  }
}
