import type { VercelRequest, VercelResponse } from '@vercel/node';

function normalizePhone(raw: string): string | null {
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) {
    return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return null;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).type('text/xml').send('<Response/>');
    }

    const body = (req.body && typeof req.body === 'object') ? req.body as Record<string, unknown> : {};
    const rawTo = String(body.to || body.To || body.destination || req.query?.to || '');
    const phone = normalizePhone(rawTo);

    const fromNumber = process.env.TWILIO_PHONE_NUMBER;
    const baseUrl = (process.env.PUBLIC_BASE_URL || `https://${req.headers.host || 'assistify-topaz.vercel.app'}`).replace(/\/$/, '');

    if (!phone || !fromNumber) {
      return res.status(200).type('text/xml').send('<Response><Hangup/></Response>');
    }

    const callback = `${baseUrl}/api/twilio-transcription`;
    // Two-way audio bridge between the browser (Twilio Client) and the destination phone.
    // Greetings intentionally omitted. Recording enabled for post-call AI transcription.
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial callerId="${escapeXml(fromNumber)}" answerOnBridge="true" record="true" recordingStatusCallback="${escapeXml(callback)}" recordingStatusCallbackEvent="completed">
    <Number>${escapeXml(phone)}</Number>
  </Dial>
</Response>`;

    return res.status(200).type('text/xml').send(twiml);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Twilio app error';
    console.error('twilio-app error:', message);
    return res.status(200).type('text/xml').send('<Response><Hangup/></Response>');
  }
}
