import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readWebhookField } from './twilio-config.js';

export const config = { runtime: 'nodejs' };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const dialStatus = readWebhookField(req, 'DialCallStatus').toLowerCase();

  res.status(200);
  res.setHeader('Content-Type', 'text/xml; charset=utf-8');

  if (dialStatus === 'no-answer' || dialStatus === 'failed') {
    return res.send(
      '<?xml version="1.0" encoding="UTF-8"?>' +
        '<Response>' +
        '<Say voice="Polly.Joanna">Thank you for calling Assistify Senior Care. All advisors are currently unavailable in the web console. Please try again shortly.</Say>' +
        '<Hangup/>' +
        '</Response>'
    );
  }

  return res.send('<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>');
}
