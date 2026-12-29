import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getTwilioCredentials } from './twilio-utils';

const base64url = (value: string) => Buffer.from(value).toString('base64url');

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { accountSid, authToken, twimlAppSid } = getTwilioCredentials();
  if (!accountSid || !authToken || !twimlAppSid) {
    return res.status(200).json({
      simulated: true,
      message: 'TWILIO_TWIML_APP_SID or Twilio credentials are not configured; running in demo mode.',
    });
  }

  try {
    const identity = String(req.query.identity || 'assistify-advisor').slice(0, 64);
    // API Key SID/Secret preferred; Account SID + Auth Token also sign Access Tokens.
    const keySid = process.env.TWILIO_API_KEY_SID || accountSid;
    const signingSecret = process.env.TWILIO_API_KEY_SECRET || authToken;
    const now = Math.floor(Date.now() / 1000);

    const header = { alg: 'HS256', typ: 'JWT', cty: 'twilio-fpa;v=1' };
    const payload = {
      jti: `${keySid}-${now}`,
      iss: keySid,
      sub: accountSid,
      iat: now,
      exp: now + 3600,
      grants: {
        identity,
        voice: { outgoing: { application_sid: twimlAppSid } },
      },
    };

    const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
    const signature = crypto.createHmac('sha256', signingSecret).update(unsigned).digest('base64url');
    return res.status(200).json({ simulated: false, token: `${unsigned}.${signature}` });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to generate Twilio access token.',
    });
  }
}
