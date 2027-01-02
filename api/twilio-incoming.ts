export const config = { runtime: 'nodejs' };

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
    const host = req.headers?.host || 'assistify-topaz.vercel.app';
    const proto = req.headers?.['x-forwarded-proto'] || 'https';
    const baseUrl = (process.env.PUBLIC_BASE_URL || `${proto}://${host}`).replace(/\/$/, '');
    const identity = process.env.TWILIO_CLIENT_IDENTITY || 'assistify-advisor';
    const callback = `${baseUrl}/api/twilio-transcription`;

    // Route incoming PSTN call to the browser Voice SDK client.
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial answerOnBridge="true" record="true" recordingStatusCallback="${escapeXml(callback)}" recordingStatusCallbackEvent="completed">
    <Client>${escapeXml(identity)}</Client>
  </Dial>
</Response>`;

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
