export function normalizePhone(raw: string): string | null {
  const cleaned = String(raw || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) {
    return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return null;
}

export function getBaseUrl(req?: { headers?: Record<string, string | string[] | undefined> }): string {
  const host = req?.headers?.host;
  const hostValue = Array.isArray(host) ? host[0] : host;
  return (process.env.PUBLIC_BASE_URL || (hostValue ? `https://${hostValue}` : 'https://assistify-topaz.vercel.app')).replace(/\/$/, '');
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

export default function handler(_req: any, res: any) {
  res.status(404).json({ error: 'Not found' });
}
