import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const maxDuration = 60;

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'FirstLightNewsBot/1.0 (+https://first-light-platform.vercel.app)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
  },
  customFields: { item: [['media:content', 'mediaContent', { keepArray: false }], ['media:thumbnail', 'mediaThumbnail', { keepArray: false }]] },
});

function articleImage(item: any): string | null {
  const candidates = [
    item.enclosure?.url,
    item.mediaThumbnail?.$?.url,
    item.mediaContent?.$?.url,
    item.mediaContent?.url,
  ];
  return candidates.find((value) => typeof value === 'string' && /^https:\/\//i.test(value)) || null;
}

async function ingest(req: Request) {
  const secret = process.env.CRON_SECRET || process.env.INGEST_SECRET;
  const expiresAt = process.env.FEED_IMPORT_EXPIRES_AT;
  const supplied = req.headers.get('authorization')?.match(/^Bearer\\s+(.+)$/i)?.[1]
    ?? req.headers.get('x-ingest-secret') ?? '';
  if (!secret || supplied !== secret) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!expiresAt || !Number.isFinite(Date.parse(expiresAt)) || Date.now() >= Date.parse(expiresAt)) {
    return NextResponse.json({ error: 'Temporary feed importer access has expired' }, { status: 410 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const feeds = (process.env.NEWS_FEEDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!url || !key || !feeds.length) return NextResponse.json({ error: 'Feed configuration incomplete' }, { status: 503 });
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { 'x-ingest-secret': secret } } });
  let imported = 0, skipped = 0;
  const errors: { feed: string; error: string }[] = [];
  const sources: { feed: string; received: number; saved: number }[] = [];
  for (const feedUrl of feeds) {
    let saved = 0;
    try {
      const feed = await parser.parseURL(feedUrl);
      const items = (feed.items || []).slice(0, 8);
      for (const item of items) {
        const title = (item.title || '').trim().replace(/\\s+/g, ' ');
        const sourceUrl = item.link?.trim();
        if (!title || !sourceUrl || !/^https?:\\/\\//i.test(sourceUrl)) { skipped++; continue; }
        const summary = (item.contentSnippet || item.summary || '').replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 500);
        const sourceName = feed.title?.trim() || new URL(feedUrl).hostname.replace(/^www\\./, '');
        const slug = (item.guid || sourceUrl).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(-80) || crypto.randomUUID();
        const { error } = await db.from('articles').upsert({
          title_en: title.slice(0, 240),
          summary_en: summary || 'Read the original report for the full story and latest updates.',
          body_en: summary || 'This is an attributed news-feed item. Read the original report at the source link.',
          slug, source_name: sourceName.slice(0, 160), source_url: sourceUrl,
          image_url: articleImage(item),
          status: 'published', published_at: item.isoDate || item.pubDate || new Date().toISOString(),
          category: 'News', author_name: 'First Light News Desk',
        }, { onConflict: 'source_url' });
        if (error) throw new Error(error.message);
        imported++; saved++;
      }
      sources.push({ feed: new URL(feedUrl).hostname, received: items.length, saved });
    } catch (error) {
      errors.push({ feed: feedUrl, error: error instanceof Error ? error.message : 'Feed could not be read' });
      sources.push({ feed: new URL(feedUrl).hostname, received: 0, saved });
    }
  }
  return NextResponse.json({ ok: errors.length === 0, imported, skipped, sources, errors, expiresAt,
    notice: 'Feed headlines and short attributed excerpts are published with source attribution and links to original reports.' });
}
export const GET = ingest;
export const POST = ingest;
