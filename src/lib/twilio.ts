import type { TranscriptLine } from '../types/crm';

export interface TwilioTokenResponse {
  simulated?: boolean;
  token?: string;
  message?: string;
  error?: string;
}

export async function fetchTwilioAccessToken(): Promise<TwilioTokenResponse> {
  try {
    const res = await fetch('/api/twilio-token');
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { simulated: true, message: 'Calling API is unavailable in local static preview.' };
    }
    return (await res.json()) as TwilioTokenResponse;
  } catch {
    return { error: 'Unable to reach the calling service.' };
  }
}

export interface TwilioCallResponse {
  simulated: boolean;
  callSid?: string;
  status?: string;
  to?: string;
  message?: string;
  error?: string;
}

export interface TwilioTranscriptResponse {
  simulated?: boolean;
  lines: TranscriptLine[];
  pending?: boolean;
  reason?: string;
  detail?: string;
  message?: string;
  error?: string;
}

export async function startTwilioCall(payload: {
  to: string;
  contactName?: string;
  organization?: string;
  advisorName?: string;
}): Promise<TwilioCallResponse> {
  try {
    const res = await fetch('/api/make-call', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as TwilioCallResponse;
  } catch {
    return { simulated: true, message: 'Offline mode: running simulated call.' };
  }
}

export async function fetchTwilioTranscript(callSid: string): Promise<TwilioTranscriptResponse> {
  try {
    const res = await fetch(`/api/twilio-transcription?callSid=${encodeURIComponent(callSid)}`);
    return (await res.json()) as TwilioTranscriptResponse;
  } catch {
    return { lines: [] };
  }
}
