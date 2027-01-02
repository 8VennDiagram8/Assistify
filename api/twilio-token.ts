import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getClientIdentity } from './twilio-config.js';

export const config = { runtime: 'nodejs' };

const encode = (value: string) => new TextEncoder().encode(value);
const base64url = (data: Uint8Array | ArrayBuffer): string => {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const apiKeySid = process.env.TWILIO_API_KEY_SID;
  const apiSecret = process.env.TWILIO_API_SECRET || process.env.TWILIO_API_KEY_SECRET;
  const twimlAppSid = process.env.TWILIO_TWIML_APP_SID;

  if (!accountSid || !apiKeySid || !apiSecret || !twimlAppSid) {
    return res.status(200).json({
      simulated: true,
      message: 'Twilio token credentials are not configured; running in demo mode.',
    });
  }

  try {
    // Always use the canonical identity so /api/twilio-incoming reaches every registered browser.
    const identity = getClientIdentity();
    const now = Math.floor(Date.now() / 1000);

    const header = { alg: 'HS256', typ: 'JWT', cty: 'twilio-fpa;v=1' };
    const payload = {
      jti: `${apiKeySid}-${now}-${Math.random().toString(36).slice(2, 8)}`,
      iss: apiKeySid,
      sub: accountSid,
      iat: now,
      exp: now + 3600,
      grants: {
        identity,
        voice: {
          outgoing: { application_sid: twimlAppSid },
          incoming: { allow: true },
        },
      },
    };

    const unsigned = `${base64url(encode(JSON.stringify(header)))}.${base64url(encode(JSON.stringify(payload)))}`;
    const key = await crypto.subtle.importKey(
      'raw',
      encode(apiSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, encode(unsigned));

    return res.status(200).json({
      success: true,
      simulated: false,
      token: `${unsigned}.${base64url(signature)}`,
      identity,
      ttl: 3600,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate token.',
    });
  }
}
