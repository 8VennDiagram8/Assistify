export interface InviteUserResponse {
  invited?: boolean;
  existing?: boolean;
  simulated?: boolean;
  userId?: string;
  message?: string;
  error?: string;
}

export async function inviteUser(payload: {
  email: string;
  fullName: string;
  role: string;
}): Promise<InviteUserResponse> {
  try {
    const res = await fetch('/api/invite-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as InviteUserResponse;
  } catch {
    return { error: 'Unable to reach the invitation service.' };
  }
}
