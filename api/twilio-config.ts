export const config = { runtime: 'nodejs' };

export const DEFAULT_CLIENT_IDENTITY = 'assistify_advisor';

/**
 * Canonical Twilio Client identity shared by /api/twilio-token, /api/twilio-incoming,
 * and /api/twilio-app so every registered browser receives inbound calls to the Twilio number.
 */
export function getClientIdentity(): string {
  const raw = String(process.env.TWILIO_CLIENT_IDENTITY || DEFAULT_CLIENT_IDENTITY).trim();
  const cleaned = raw.replace(/[^A-Za-z0-9_]/g, '_');
  return cleaned.slice(0, 64) || DEFAULT_CLIENT_IDENTITY;
}

export function escapeXml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function readWebhookField(
  req: { body?: unknown; query?: Record<string, string | string[] | undefined> },
  key: string
): string {
  const body = req.body;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const val = (body as Record<string, unknown>)[key];
    if (typeof val === 'string') return val;
  }
  if (typeof body === 'string') {
    try {
      const val = new URLSearchParams(body).get(key);
      if (val) return val;
    } catch {
      // fall through to query
    }
  }
  const qVal = req.query?.[key];
  if (typeof qVal === 'string') return qVal;
  if (Array.isArray(qVal) && typeof qVal[0] === 'string') return qVal[0];
  return '';
}

export function buildIncomingTwiml(
  req: { body?: unknown; query?: Record<string, string | string[] | undefined>; headers?: Record<string, string | string[] | undefined> },
  baseUrl: string
): string {
  const callerPhone = readWebhookField(req, 'From');
  const callerName = readWebhookField(req, 'CallerName') || readWebhookField(req, 'CallerCidName');
  const identity = getClientIdentity();
  const doneCallback = `${baseUrl}/api/twilio-incoming-done`;

  const params: string[] = [];
  if (callerPhone) {
    params.push(`<Parameter name="callerPhone" value="${escapeXml(callerPhone)}" />`);
  }
  if (callerName) {
    params.push(`<Parameter name="callerName" value="${escapeXml(callerName)}" />`);
  }

  // Note: answerOnBridge is intentionally omitted so Twilio immediately answers the
  // PSTN leg and establishes bidirectional RTP before bridging to the WebRTC browser leg.
  // callerId is omitted so Twilio preserves the caller's mobile number in call.parameters.From.
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<Response>' +
    `<Dial action="${escapeXml(doneCallback)}" method="POST" timeout="35">` +
    '<Client>' +
    `<Identity>${escapeXml(identity)}</Identity>` +
    params.join('') +
    '</Client>' +
    '</Dial>' +
    '</Response>'
  );
}

export default function handler(_req: any, res: any) {
  res.status(404).json({ error: 'Not found' });
}
