import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

interface InvitePayload {
  email?: string;
  fullName?: string;
  role?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, fullName, role = 'advisor' } = (req.body || {}) as InvitePayload;
  const cleanEmail = email?.trim().toLowerCase() || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const redirectTo = (process.env.PUBLIC_BASE_URL || 'https://assistify-topaz.vercel.app').replace(/\/$/, '');

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(200).json({
      simulated: true,
      message: 'SUPABASE_SERVICE_ROLE_KEY is not configured; invitation logged in demo mode.',
    });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const { data: userPage, error: listError } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (listError) throw listError;

    const existing = userPage.users.find(
      (user) => user.email?.toLowerCase() === cleanEmail
    );

    if (existing) {
      // Existing accounts get a password reset link instead of a new invite.
      const { error: resetError } = await admin.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo,
      });
      if (resetError) throw resetError;
      return res.status(200).json({
        invited: false,
        existing: true,
        message: 'An account already exists for this email. A password setup link was sent instead.',
      });
    }

    const { data, error } = await admin.auth.admin.inviteUserByEmail(cleanEmail, {
      redirectTo,
      data: { full_name: fullName?.trim() || cleanEmail.split('@')[0], role },
    });
    if (error) throw error;

    return res.status(200).json({ invited: true, userId: data.user?.id, redirectTo });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to invite user.';
    return res.status(400).json({ error: message });
  }
}
