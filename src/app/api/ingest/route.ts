import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { getAdminDb } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const secret = process.env.INGEST_SECRET || process.env.CRON_SECRET;
  const bearer = req.headers.get('authorization')?.replace(/^Bearer\\s+/i, '');
  const supplied = req.headers.get('x-ingest-secret') || bearer;
  if (!secret || supplied !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const feeds = (process.env.NEWS_FEEDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!feeds.length) {
    return NextResponse.json({ error: 'No news feeds configured' }, { status: 400 });
  }

  let adminDb;
  try {
    adminDb = getAdminDb();
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Supabase server configuration is incomplete',
    }, { status: 503 });
  }

  const parser = new Parser({ timeout: 12000 });
  let imported = 0;
  const errors: string[] = [];

  for (const url of feeds) {
    try {
      const feed = await parser.parseURL(url);
      for (const item of (feed.items || []).slice(0, 20)) {
        const link = item.link;
        if (!link || !item.title) continue;
        const slug = String(item.guid || link)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(-80) || crypto.randomUUID();

        const { error } = await adminDb.from('articles').upsert({
          title_en: item.title.slice(0, 240),
          summary_en: (item.contentSnippet || item.summary || '').slice(0, 600),
          body_en: 'This is an attributed news-feed item. Read the original report at the source link.',
          slug,
          source_name: feed.title || new URL(url).hostname,
          source_url: link,
          status: 'draft',
          published_at: item.isoDate || new Date().toISOString(),
          category: 'News',
          author_name: 'First Light News Desk',
        }, { onConflict: 'source_url' });

        if (!error) imported++;
        else errors.push(error.message);
      }
    } catch (error) {
      errors.push(`${url}: ${error instanceof Error ? error.message : 'Feed error'}`);
    }
  }

  return NextResponse.json({
    imported,
    errors,
    notice: 'Imported items remain drafts until editorial review and approval.',
  });
}
