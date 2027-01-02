export const config = { runtime: 'nodejs' };

function normalizePhone(raw: string): string | null {
  const cleaned = String(raw || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return null;
}

function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default async function handler(req: any, res: any) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const query = req.query && typeof req.query === 'object' ? req.query : {};
    const rawTo = body.to || body.To || body.destination || query.to || query.To || '';
    const phone = normalizePhone(rawTo);

    const fromNumber = process.env.TWILIO_PHONE_NUMBER || '';
    const host = req.headers?.host || 'assistify-topaz.vercel.app';
    const proto = req.headers?.['x-forwarded-proto'] || 'https';
    const baseUrl = (process.env.PUBLIC_BASE_URL || `${proto}://${host}`).replace(/\/$/, '');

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
