# Deployment path

## Recommended launch stack
- Hosting: Vercel (Next.js)
- Database/auth/storage: Supabase
- Domain: register a domain of your choice and point DNS to hosting
- Ads: apply to an ad network; insert approved provider code only after consent setup
- Scheduled ingestion: GitHub Actions workflow included

## Before launch
1. Create Supabase project and run `supabase/schema.sql`.
2. Create an Auth user for the owner. Insert/update profile:
   `insert into public.profiles(id,display_name,role) values ('AUTH-USER-UUID','Azad Dubey','admin') on conflict(id) do update set role='admin',display_name='Azad Dubey';`
3. Set environment variables in Vercel using `.env.example`.
4. Set `SITE_URL` and `INGEST_SECRET` as GitHub repository secrets.
5. Add permitted RSS feeds in `NEWS_FEEDS`; imports arrive as drafts.
6. Publish only after a human editor checks accuracy, translation, attribution and legal/ethical issues.
7. Add provider-specific consent management, privacy and cookie disclosures, terms, editorial standards and corrections process.
8. Deploy and test the mobile experience, login, article publishing, Hindi content, location filters, sitemap and analytics.

## Current limitations to resolve before public launch
- Feed ingestion creates draft records; no automatic publishing.
- The dashboard currently supports article creation and basic list view; implement edit/delete, media upload, opinion/video moderation and ad campaign management for a full newsroom CMS.
- The public opinion API stores pending submissions; create an authenticated moderation screen and anti-spam/rate-limit controls.
- Video table exists; implement verified video management and player integration.
- Add sitemap generation and structured data once the final domain is known.
- The initial district page is filterable by URL; expand state/district selector data and localization.
- The ad slot is a placeholder, not a live ad network integration.
