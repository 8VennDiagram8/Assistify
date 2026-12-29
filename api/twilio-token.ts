import type { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { getTwilioCredentials } from './twilio-utils';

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
    // Twilio AccessToken expects (accountSid, keySid, secret, options).
    // API Key SID/Secret are preferred; Account SID/Auth Token also work for signing.
    const keySid = process.env.TWILIO_API_KEY_SID || accountSid;
    const signingSecret = process.env.TWILIO_API_KEY_SECRET || authToken;
    const token = new twilio.jwt.AccessToken(accountSid, keySid, signingSecret, { identity });
    token.addGrant(
      new twilio.jwt.AccessToken.VoiceGrant({
        outgoingApplicationSid: twimlAppSid,
      })
    );
    return res.status(200).json({ simulated: false, token: token.toJwt() });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to generate Twilio access token.',
    });
  }
}
