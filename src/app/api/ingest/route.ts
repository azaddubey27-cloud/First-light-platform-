import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const maxDuration = 60;

async function ingest(req: Request) {
  const secret = process.env.CRON_SECRET || process.env.INGEST_SECRET;
  const expiresAt = process.env.FEED_IMPORT_EXPIRES_AT;
  const supplied = req.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
    ?? req.headers.get('x-ingest-secret')
    ?? '';

  if (!secret || supplied !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!expiresAt || Date.now() >= Date.parse(expiresAt)) {
    return NextResponse.json({ error: 'Temporary feed importer access has expired' }, { status: 410 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const feeds = (process.env.NEWS_FEEDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!url || !key || !feeds.length) {
    return NextResponse.json({ error: 'Feed configuration incomplete' }, { status: 503 });
  }

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'x-ingest-secret': secret } },
  });
  const parser = new Parser({ timeout: 8000 });
  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const feedUrl of feeds) {
    try {
      const feed = await parser.parseURL(feedUrl);
      for (const item of (feed.items || []).slice(0, 8)) {
        if (!item.link || !item.title) { skipped++; continue; }
        const sourceUrl = item.link;
        const slug = String(item.guid || sourceUrl).toLowerCase()
          .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(-80) || crypto.randomUUID();

        const { error } = await db.from('articles').upsert({
          title_en: item.title.slice(0, 240),
          summary_en: (item.contentSnippet || item.summary || '').slice(0, 600),
          body_en: 'This is an attributed news-feed item. Read the original report at the source link.',
          slug,
          source_name: feed.title || new URL(feedUrl).hostname,
          source_url: sourceUrl,
          status: 'draft',
          published_at: item.isoDate || new Date().toISOString(),
          category: 'News',
          author_name: 'First Light News Desk',
        }, { onConflict: 'source_url' });

        if (error) errors.push(feedUrl + ': ' + error.message);
        else imported++;
      }
    } catch (error) {
      errors.push(feedUrl + ': ' + (error instanceof Error ? error.message : 'Feed error'));
    }
  }

  return NextResponse.json({
    imported,
    skipped,
    errors,
    expiresAt,
    notice: 'Imported articles are saved as drafts for editorial review.',
  });
}

export const GET = ingest;
export const POST = ingest;
