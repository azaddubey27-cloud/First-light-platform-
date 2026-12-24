import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { getAdminDb } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!process.env.INGEST_SECRET || req.headers.get('x-ingest-secret') !== process.env.INGEST_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const feeds = (process.env.NEWS_FEEDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!feeds.length) {
    return NextResponse.json({ error: 'No authorized feeds configured' }, { status: 400 });
  }

  const adminDb = getAdminDb();
  const parser = new Parser({ timeout: 12000 });
  let imported = 0;
  const errors: string[] = [];

  for (const url of feeds) {
    try {
      const feed = await parser.parseURL(url);
      for (const item of (feed.items || []).slice(0, 25)) {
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
          body_en: 'This item is an attributed feed listing. Read the original report at the source link.',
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
    notice: 'Imported items are drafts and require editorial review before publication.',
  });
}
