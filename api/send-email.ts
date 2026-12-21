import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resend } from 'resend';

const resendApiKey = process.env.RESEND_API_KEY;
const fromEmail = process.env.RESEND_FROM_EMAIL || 'Assistify Care <advisors@assistify.care>';

interface EmailPayload {
  to: string | string[];
  subject: string;
  recipientName?: string;
  body: string;
  category?: 'placement_packet' | 'tour_confirmation' | 'team_invite' | 'campaign';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, subject, recipientName, body, category = 'placement_packet' } =
    (req.body || {}) as EmailPayload;

  if (!to || !subject || !body) {
    return res.status(400).json({ error: 'Missing required fields: to, subject, body' });
  }

  if (!resendApiKey) {
    return res.status(200).json({
      simulated: true,
      id: `sim_${Date.now()}`,
      message: 'RESEND_API_KEY is not configured; email logged in simulation mode.',
    });
  }

  try {
    const resend = new Resend(resendApiKey);
    const safeName = recipientName ? `Hello ${recipientName},` : 'Hello,';
    const badgeLabel =
      category === 'tour_confirmation'
        ? 'Tour Confirmation'
        : category === 'team_invite'
          ? 'Team Invitation'
          : category === 'campaign'
            ? 'Partner Outreach'
            : 'Senior Care Placement Packet';

    const html = `
      <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; background:#F4F6F4; padding:32px; color:#1D2D24;">
        <div style="max-width:580px; margin:0 auto; background:#FFFFFF; border-radius:14px; border:1px solid #DCE3DC; overflow:hidden;">
          <div style="background:#2F4F3E; padding:20px 28px; color:#FFFFFF;">
            <span style="font-size:11px; text-transform:uppercase; letter-spacing:0.08em; color:#C8A96A; font-weight:600;">${badgeLabel}</span>
            <h1 style="margin:6px 0 0; font-size:20px; font-weight:600;">Assistify Senior Care</h1>
          </div>
          <div style="padding:28px; line-height:1.6; font-size:15px;">
            <p style="margin-top:0;">${safeName}</p>
            <div style="white-space:pre-line;">${body}</div>
            <hr style="border:none; border-top:1px solid #E6EBE6; margin:24px 0;" />
            <p style="font-size:12px; color:#5C7064; margin:0;">
              Sent via Assistify CRM · Compassionate Eldercare Placement &amp; Caretaker Services
            </p>
          </div>
        </div>
      </div>
    `;

    const result = await resend.emails.send({
      from: fromEmail,
      to,
      subject,
      html,
    });

    return res.status(200).json({ simulated: false, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to send email';
    return res.status(500).json({ error: message });
  }
}
