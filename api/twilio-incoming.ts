import type { VercelRequest, VercelResponse } from '@vercel/node';
import { buildIncomingTwiml } from './twilio-config.js';
import { getBaseUrl } from './twilio-utils.js';

export const config = { runtime: 'nodejs' };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const baseUrl = getBaseUrl(req);
    const twiml = buildIncomingTwiml(req, baseUrl);
    res.status(200);
    res.setHeader('Content-Type', 'text/xml; charset=utf-8');
    return res.send(twiml);
  } catch (error) {
    console.error('twilio-incoming error', error);
    res.status(200);
    res.setHeader('Content-Type', 'text/xml; charset=utf-8');
    return res.send('<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>');
  }
}
