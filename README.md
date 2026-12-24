# First Light — bilingual news platform

**First Light** is a Next.js + Supabase implementation scaffold for a Hindi/English digital newsroom.
Editor-in-Chief: **Azad Dubey**. Business model: free access supported by advertising.

## Architecture
- Next.js App Router + TypeScript
- Supabase Auth, Postgres, Storage, Row Level Security
- RSS ingestion endpoint for authorized feeds; summaries/snippets only, with source attribution
- Admin dashboard for editorial publishing
- Hindi/English article fields and locale switch
- District/state taxonomy
- Reader opinion submissions with moderation status
- Video embeds/links (use verified footage and licensed hosting)
- Ad placement components for a publisher's ad network

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env.local` and fill in Supabase values.
3. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
4. Install and run:
   ```bash
   npm install
   npm run dev
   ```
5. Open http://localhost:3000.

## First admin
- Sign up using Supabase Auth.
- In Supabase SQL editor, add your authenticated user UUID to `public.profiles` and set `role='admin'`.
- Admin route: `/admin`.

## Configure authorized RSS feeds
Set `NEWS_FEEDS` to a comma-separated list of feed URLs you are authorized to ingest. Example:
`NEWS_FEEDS=https://publisher.example/feed.xml`
The sample is intentionally not preloaded with third-party feeds. Confirm terms, attribution and reuse permissions first.
Call `POST /api/ingest` with header `x-ingest-secret: <INGEST_SECRET>` from a scheduler (GitHub Actions, cron service, etc.).

The ingestion route stores headline, canonical URL, publication date, source and a short feed-provided description. It does not download or republish full articles or images.

## Configure advertising
Set `NEXT_PUBLIC_ADS_ENABLED=true` after approval by your ad provider. Replace the placeholder ad component with the provider's official code and follow its consent, privacy and placement policies. Do not click your own ads or encourage invalid traffic.

## Go live checklist
- [ ] Set production Supabase URL and keys; never expose service role key to browser.
- [ ] Add your first admin account and test RLS.
- [ ] Configure authorized news feeds and ingestion secret.
- [ ] Add editorial review before publication; automated imports are drafts by default.
- [ ] Add domain, HTTPS, canonical URLs, sitemap and Search Console.
- [ ] Add privacy policy, terms, corrections policy, editorial standards, ownership/contact details.
- [ ] Add cookie/consent management appropriate to your audience and ad provider.
- [ ] Configure backups, monitoring, rate limiting, spam protection and moderation workflow.
- [ ] Verify all incident footage, provenance, context, rights and safety before publication.
- [ ] Add real newsroom contact details and test accessibility/mobile layouts.

## Important status
This repository is an implementation scaffold, not a hosted production service. It cannot go live until you create/configure external services and provide credentials, domain, licensed feed sources and ad-network approval. Never commit `.env.local`.
