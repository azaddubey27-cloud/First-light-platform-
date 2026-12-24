# Deployment path

## Recommended launch stack
- Hosting: Vercel (Next.js)
- Database/auth/storage: Supabase
- Domain: register a domain of your choice and point DNS to hosting
- Ads: apply to an ad network; insert approved provider code only after consent setup
- Scheduled ingestion: GitHub Actions workflow included

## Supabase Auth and protected newsroom

1. Create a Supabase project, then run the complete `supabase/schema.sql` file in **SQL Editor**.
2. In Supabase **Authentication → URL Configuration**, set the Site URL to your deployed site (for example, your Vercel domain). Add these Redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://YOUR-VERCEL-DOMAIN/auth/callback`
   - `https://YOUR-CUSTOM-DOMAIN/auth/callback` (when configured)
3. In Supabase **Project Settings → API**, copy the Project URL and publishable key. Set these Vercel environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only; never prefix with `NEXT_PUBLIC_`)
   - `NEXT_PUBLIC_SITE_URL`
   - `INGEST_SECRET`
   Also configure `NEWS_FEEDS` if feed ingestion is required.
4. Deploy/redeploy the Vercel project after adding environment variables.
5. Open `/login`, create the owner's account, and confirm the email. New accounts are assigned the least-privileged `reader` role automatically.
6. In Supabase SQL Editor, promote only the owner's confirmed account to admin. Replace the email with the exact account email:
   ```sql
   update public.profiles p
   set role = 'admin', display_name = 'Azad Dubey'
   from auth.users u
   where p.id = u.id and lower(u.email) = lower('OWNER_EMAIL');
   ```
   Confirm one row was updated. Do not make the role editable in the signup form or user metadata.
7. Sign out and sign back in, then visit `/admin`. The middleware checks the Supabase session and redirects signed-out visitors to `/login`; the server-rendered admin page separately checks the database role. RLS policies also enforce staff access to editorial data.
8. Keep the service-role key only in Vercel server environment variables. Never paste it into browser code, GitHub commits, chat, or a `NEXT_PUBLIC_*` variable.

The login page supports email/password sign-in and signup. Signup confirmation redirects through `/auth/callback`. For production, keep email confirmation enabled and configure the Supabase email templates and SMTP deliverability.

## Before launch
1. Set `SITE_URL` and `INGEST_SECRET` as GitHub repository secrets if the scheduled workflow uses them.
2. Add permitted RSS feeds in `NEWS_FEEDS`; imports arrive as drafts.
3. Publish only after a human editor checks accuracy, translation, attribution and legal/ethical issues.
4. Add provider-specific consent management, privacy and cookie disclosures, terms, editorial standards and corrections process.
5. Deploy and test the mobile experience, login, article publishing, Hindi content, location filters, sitemap and analytics.

## Current limitations to resolve before public launch
- Feed ingestion creates draft records; no automatic publishing.
- The dashboard currently supports article creation and basic list view; implement edit/delete, media upload, opinion/video moderation and ad campaign management for a full newsroom CMS.
- The public opinion API stores pending submissions; create an authenticated moderation screen and anti-spam/rate-limit controls.
- Video table exists; implement verified video management and player integration.
- Add sitemap generation and structured data once the final domain is known.
- The initial district page is filterable by URL; expand state/district selector data and localization.
- The ad slot is a placeholder, not a live ad network integration.
