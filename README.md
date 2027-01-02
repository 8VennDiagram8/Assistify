# Assistify CRM (PWA)

**Assistify** is a Progressive Web App (PWA) CRM built for **care-taker services, senior care placement advisors, and eldercare sales teams**, styled in a calming **matte green** (`#2F4F3E`) design system.

## Tech Stack
- **Frontend**: Vite, React, TypeScript, Tailwind CSS v4, Lucide Icons, `vite-plugin-pwa`
- **Database & Auth**: Supabase (`supabase/schema.sql` with RLS policies)
- **Transactional Email**: Resend via Vercel Serverless Function (`api/send-email.ts`)
- **Hosting & CI**: Vercel (`vercel.json`) + GitHub Actions (`.github/workflows/ci.yml`)

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run typecheck
npm run build
```

## Environment Variables
Copy `.env.example` to `.env.local` (and configure the same keys in Vercel Project Settings):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-side only, used by `/api/invite-user`)
- `PUBLIC_BASE_URL` (e.g. `https://assistify-topaz.vercel.app`)
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_TWIML_APP_SID` (server-side only, used by `/api/twilio-token`, `/api/twilio-app`, `/api/make-call`)

## Cross-device CRM data sync (Supabase)
Run `supabase/workspace_state.sql` in the Supabase SQL Editor. This creates a shared `workspace_state` row (RLS-protected for authenticated users) where the app stores the CRM workspace JSON.

- Signed-in users: share one global workspace (everyone can view/edit/update/remove the same data), synced across devices.
- Demo/guest mode: local sample data only (never synced).
- If the table is missing, the app falls back to local device storage.

## Two-way web calling with Twilio
The Sources & Contacts call dialog uses the Twilio Voice JS SDK for true two-way browser-to-phone audio (microphone + speaker, mute, live timer, and hang-up that ends both legs). To enable it:
1. In Twilio Console → **Voice → TwiML Apps**, create an app (or use an existing one) with **Voice webhook** set to `https://assistify-topaz.vercel.app/api/twilio-app` (HTTP POST).
2. Set `TWILIO_TWIML_APP_SID` to that App SID (starts with `AP...`) along with `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY_SID`, `TWILIO_API_SECRET`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER` in Vercel.
3. For **inbound calls** (phone -> web app), set your Twilio phone number's **A CALL COMES IN** webhook to `https://assistify-topaz.vercel.app/api/twilio-incoming` (HTTP POST). The signed-in web app listens and shows an Answer/Decline UI.
4. Browser microphone permission is required when starting/answering a call.

Greeting prompts are intentionally disabled for now (`ENABLE_GREETINGS = false` in `api/make-call.ts`).

## AI call transcription
Calls are recorded (`<Dial record="true">`). After a call ends, `/api/twilio-transcription` fetches the Twilio recording and sends it to Gemini for transcription.

- Set `GEMINI_API_KEY` in Vercel env vars (server-side only).
- Optional: `GEMINI_TRANSCRIBE_MODEL` (default `gemini-transcribe-1`).
- No Groq/Whisper SDK is required; the server uses HTTPS fetch.
- Without `GEMINI_API_KEY`, calls still work but Call Logs will show no transcript.
- Twilio must be able to access the recording (default Twilio recording settings are fine).

> Never commit real secrets or place service-role/auth tokens in `VITE_*` variables.

## Supabase Auth URL configuration
Supabase builds invite/confirmation/recovery email links from **Authentication → URL Configuration → Site URL**. If it is set to `http://localhost:5173`, invited staff receive links pointing to localhost.

Set these in the Supabase dashboard (and in Supabase CLI config if you use it):
- **Site URL**: `https://assistify-topaz.vercel.app`
- **Redirect URLs**: `https://assistify-topaz.vercel.app/**`

The `/api/invite-user` endpoint also passes `redirectTo: PUBLIC_BASE_URL` when inviting users via the Admin API, so invitation links always open the deployed app.

Staff accounts are created only by an admin from **Members → Invite member**; public sign-up is disabled — the sign-in screen is for employees only.

> Without Supabase or Resend keys configured, Assistify automatically runs in **local-persisted PWA demo mode** (`localStorage`) so you can test every workflow immediately.
