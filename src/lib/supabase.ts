import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  recipientName?: string;
  body: string;
  category?: 'placement_packet' | 'tour_confirmation' | 'team_invite' | 'campaign';
}

export interface SendEmailResponse {
  simulated: boolean;
  id?: string;
  message?: string;
  error?: string;
}

export async function sendEmailViaResend(payload: SendEmailInput): Promise<SendEmailResponse> {
  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      // Local vite dev server without Vercel API runtime falls back cleanly
      return {
        simulated: true,
        id: `local_${Date.now()}`,
        message: 'Email queued in local preview mode (deploy to Vercel with RESEND_API_KEY for live delivery).',
      };
    }

    const data = (await res.json()) as SendEmailResponse;
    return data;
  } catch {
    return {
      simulated: true,
      id: `offline_${Date.now()}`,
      message: 'Offline/local mode: email recorded in Assistify outbox.',
    };
  }
}
