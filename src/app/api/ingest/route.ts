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
  customFields: {
    item: [
      ['media:content', 'mediaContent', { keepArray: false }],
      ['media:thumbnail', 'mediaThumbnail', { keepArray: false }],
    ],
  },
});

function articleImage(item: any): string | null {
  const candidates = [
    item.enclosure?.url,
    item.mediaThumbnail?.$?.url,
    item.mediaContent?.$?.url,
    item.mediaContent?.url,
    item.image?.url,
  ];
  for (const value of candidates) {
    if (typeof value !== 'string') continue;
    try {
      const parsed = new URL(value);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return value;
    } catch {}
  }
  return null;
}

async function ingest(req: Request) {
  const secret = process.env.CRON_SECRET || process.env.INGEST_SECRET;
  const expiresAt = process.env.FEED_IMPORT_EXPIRES_AT;
  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const supplied = bearer || req.headers.get('x-ingest-secret') || '';

  if (!secret || supplied !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!expiresAt || !Number.isFinite(Date.parse(expiresAt)) || Date.now() >= Date.parse(expiresAt)) {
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
  let imported = 0;
  let skipped = 0;
  const errors: { feed: string; error: string }[] = [];
  const sources: { feed: string; received: number; saved: number; withImages: number }[] = [];

  for (const feedUrl of feeds) {
    let saved = 0;
    let withImages = 0;
    try {
      const feed = await parser.parseURL(feedUrl);
      const items = (feed.items || []).slice(0, 8);
      for (const item of items) {
        const title = (item.title || '').trim().replace(/\s+/g, ' ');
        const sourceUrl = item.link?.trim();
        let validSource = false;
        try {
          const parsed = new URL(sourceUrl || '');
          validSource = parsed.protocol === 'https:' || parsed.protocol === 'http:';
        } catch {}
        if (!title || !validSource || !sourceUrl) {
          skipped++;
          continue;
        }

        const summary = (item.contentSnippet || item.summary || '')
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 500);
        const sourceName = feed.title?.trim() || new URL(feedUrl).hostname.replace(/^www\./, '');
        const slug = (item.guid || sourceUrl)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(-80) || crypto.randomUUID();
        const imageUrl = articleImage(item);

        const { error } = await db.from('articles').upsert({
          title_en: title.slice(0, 240),
          summary_en: summary || 'Read the original report for the full story and latest updates.',
          body_en: summary || 'This is an attributed news-feed item. Read the original report at the source link.',
          slug,
          source_name: sourceName.slice(0, 160),
          source_url: sourceUrl,
          image_url: imageUrl,
          status: 'published',
          published_at: item.isoDate || item.pubDate || new Date().toISOString(),
          category: 'News',
          author_name: 'First Light News Desk',
        }, { onConflict: 'source_url' });

        if (error) throw new Error(error.message);
        imported++;
        saved++;
        if (imageUrl) withImages++;
      }
      sources.push({ feed: new URL(feedUrl).hostname, received: items.length, saved, withImages });
    } catch (error) {
      errors.push({
        feed: feedUrl,
        error: error instanceof Error ? error.message : 'Feed could not be read',
      });
      sources.push({ feed: new URL(feedUrl).hostname, received: 0, saved, withImages });
    }
  }

  return NextResponse.json({
    ok: errors.length === 0,
    imported,
    skipped,
    sources,
    errors,
    expiresAt,
    notice: 'Feed headlines and short attributed excerpts are published with source attribution and links to original reports.',
  });
}

export const GET = ingest;
export const POST = ingest;
