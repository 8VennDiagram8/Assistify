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
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

> Without Supabase or Resend keys configured, Assistify automatically runs in **local-persisted PWA demo mode** (`localStorage`) so you can test every workflow immediately.
