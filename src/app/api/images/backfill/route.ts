import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { findOpenverseImage, unsplashFallback } from '@/lib/openverse';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET || process.env.INGEST_SECRET;
  const expiresAt = process.env.FEED_IMPORT_EXPIRES_AT;
  const auth = req.headers.get('authorization') || '';
  const supplied = auth.startsWith('Bearer ') ? auth.slice(7) : req.headers.get('x-ingest-secret') || new URL(req.url).searchParams.get('token') || '';

  if (!secret || supplied !== secret) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!expiresAt || !Number.isFinite(Date.parse(expiresAt)) || Date.now() >= Date.parse(expiresAt)) {
    return NextResponse.json({ error: 'Temporary image-import access has expired' }, { status: 410 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.json({ error: 'Supabase configuration incomplete' }, { status: 503 });

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'x-ingest-secret': secret } },
  });

  const { data: articles, error } = await db.from('articles')
    .select('id,title_en,image_url,image_license')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const imageCounts = new Map<string, number>();
  for (const article of articles || []) {
    if (article.image_url) imageCounts.set(article.image_url, (imageCounts.get(article.image_url) || 0) + 1);
  }
  const allNeedingRefresh = (articles || []).filter((article: any) =>
    !article.image_url || !article.image_license || (imageCounts.get(article.image_url) || 0) > 1
  );
  // Keep each serverless run below its execution limit; invoke repeatedly until pending is zero.
  const needsRefresh = allNeedingRefresh.slice(0, 4);
  const retainedImages = new Set((articles || [])
    .filter((article: any) => !needsRefresh.some((candidate: any) => candidate.id === article.id))
    .map((article: any) => article.image_url).filter(Boolean));

  let updated = 0;
  let openLicensed = 0;
  let commonsLicensed = 0;
  let illustrativeFallbacks = 0;
  const failures: string[] = [];

  for (const article of needsRefresh) {
    try {
      let image = await findOpenverseImage(article.title_en);
      if (image && retainedImages.has(image.image_url)) {
        image = await findOpenverseImage(article.title_en + ' ' + article.id.slice(0, 8));
      }
      if (!image || retainedImages.has(image.image_url)) {
        // Choose a topic-appropriate stock image that is not already assigned to
        // another published story. Try alternate deterministic picks before giving up.
        let uniqueFallback = unsplashFallback(article.title_en + ' ' + article.id);
        for (let attempt = 0; retainedImages.has(uniqueFallback.image_url) && attempt < 48; attempt++) {
          uniqueFallback = unsplashFallback(article.title_en + ' ' + article.id + ' alternative-' + attempt);
        }
        image = uniqueFallback;
        illustrativeFallbacks++;
      } else if (image.image_source_url.includes('commons.wikimedia.org')) {
        commonsLicensed++;
      } else {
        openLicensed++;
      }

      const { error: updateError } = await db.from('articles').update({
        image_url: image.image_url,
        image_credit: image.image_credit,
        image_license: image.image_license,
        image_source_url: image.image_source_url,
        image_license_url: image.image_license_url,
      }).eq('id', article.id);
      if (updateError) failures.push(article.id + ': ' + updateError.message);
      else {
        updated++;
        retainedImages.add(image.image_url);
      }
    } catch (error) {
      failures.push(article.id + ': ' + (error instanceof Error ? error.message : 'Image update failed'));
    }
  }

  return NextResponse.json({
    ok: failures.length === 0,
    scanned: (articles || []).length,
    needingRefresh: needsRefresh.length,
    pending: Math.max(0, allNeedingRefresh.length - updated),
    updated,
    openLicensed,
    commonsLicensed,
    illustrativeFallbacks,
    failures,
    source: 'Openverse and Wikimedia Commons; commercial-use licences or public-domain records are required. Unsplash is only a clearly labelled illustrative fallback.',
  });
}
