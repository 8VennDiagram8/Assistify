import type { VercelRequest, VercelResponse } from '@vercel/node';

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const FROM_NUMBER = process.env.TWILIO_PHONE_NUMBER;

interface CallPayload {
  to?: string;
  contactName?: string;
  organization?: string;
  advisorName?: string;
}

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, contactName, organization, advisorName } = (req.body || {}) as CallPayload;
  const phone = to ? normalizePhone(to) : null;
  if (!phone) {
    return res.status(400).json({ error: 'Enter a valid mobile or landline number (e.g. +14155550100).' });
  }

  // Fall back to demo mode when Twilio credentials are not configured on the server.
  if (!ACCOUNT_SID || !AUTH_TOKEN || !FROM_NUMBER) {
    return res.status(200).json({
      simulated: true,
      to: phone,
      message: 'TWILIO_AUTH_TOKEN or TWILIO_PHONE_NUMBER is not configured; running in demo simulation mode.',
    });
  }

  // Twilio webhooks must point to the deployed public URL.
  const baseUrl = (process.env.PUBLIC_BASE_URL || 'https://assistify-topaz.vercel.app').replace(/\/$/, '');

  const greeting = `Hello ${contactName || 'there'}, this is ${advisorName || 'an advisor'} from Assistify, calling about senior care options${organization ? ` with ${organization}` : ''}. Please stay on the line after the tone so we can continue our conversation.`;

  const twiml = `<Response>
    <Say voice="Polly.Joanna">${greeting.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Say>
    <Record maxLength="600" transcribe="true" playBeep="false" silenceTimeout="5" transcribeCallback="${baseUrl}/api/twilio-transcription" />
    <Say voice="Polly.Joanna">Thank you for speaking with Assistify. Goodbye.</Say>
  </Response>`;

  const form = new URLSearchParams({
    From: FROM_NUMBER,
    To: phone,
    Twiml: twiml,
    StatusCallback: `${baseUrl}/api/twilio-transcription`,
    StatusCallbackEvent: 'initiated ringing in-progress completed',
  });

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${ACCOUNT_SID}/Calls.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${ACCOUNT_SID}:${AUTH_TOKEN}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      }
    );

    const data = (await response.json()) as {
      sid?: string;
      status?: string;
      message?: string;
      code?: number;
    };

    if (!response.ok || !data.sid) {
      return res.status(502).json({
        error: data.message || 'Twilio could not place the call.',
        twilioCode: data.code,
      });
    }

    return res.status(200).json({
      simulated: false,
      callSid: data.sid,
      status: data.status,
      to: phone,
    });
  } catch (error) {
    return res.status(502).json({
      error: error instanceof Error ? error.message : 'Failed to reach Twilio.',
    });
  }
}
