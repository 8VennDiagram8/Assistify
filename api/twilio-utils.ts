import type { VercelRequest } from '@vercel/node';

export function normalizePhone(raw: string): string | null {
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

export function getBaseUrl(req?: VercelRequest): string {
  return (process.env.PUBLIC_BASE_URL || (req ? `https://${req.headers.host || 'assistify-topaz.vercel.app'}` : 'https://assistify-topaz.vercel.app')).replace(/\/$/, '');
}

export function getTwilioCredentials() {
  return {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    fromNumber: process.env.TWILIO_PHONE_NUMBER,
    twimlAppSid: process.env.TWILIO_TWIML_APP_SID,
  };
}

export function twilioAuthHeader(accountSid: string, authToken: string): string {
  return `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`;
}

// Prevent Vercel from treating this shared helper as a broken serverless function.
export default function handler(_req: VercelRequest, res: { status: (code: number) => { json: (body: unknown) => void } }) {
  res.status(404).json({ error: 'Not found' });
}
