import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { findOpenverseImage, unsplashFallback } from '@/lib/openverse';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET || process.env.INGEST_SECRET;
  const expiresAt = process.env.FEED_IMPORT_EXPIRES_AT;
  const auth = req.headers.get('authorization') || '';
  const supplied = auth.startsWith('Bearer ') ? auth.slice(7) : req.headers.get('x-ingest-secret') || '';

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
    .select('id,title_en')
    .eq('status', 'published')
    .is('image_license', null)
    .order('published_at', { ascending: false })
    .limit(40);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let updated = 0;
  let openLicensed = 0;
  const failures: string[] = [];

  for (let i = 0; i < (articles || []).length; i += 6) {
    const batch = (articles || []).slice(i, i + 6);
    const matches = await Promise.all(batch.map((article: any) => findOpenverseImage(article.title_en)));
    for (let j = 0; j < batch.length; j++) {
      const image = matches[j] || unsplashFallback(batch[j].title_en);
      const { error: updateError } = await db.from('articles').update({
        image_url: image.image_url,
        image_credit: image.image_credit,
        image_license: image.image_license,
        image_source_url: image.image_source_url,
        image_license_url: image.image_license_url,
      }).eq('id', batch[j].id);
      if (updateError) failures.push(batch[j].id + ': ' + updateError.message);
      else {
        updated++;
        if (matches[j]) openLicensed++;
      }
    }
  }

  return NextResponse.json({
    ok: failures.length === 0,
    scanned: (articles || []).length,
    updated,
    openLicensed,
    illustrativeFallbacks: updated - openLicensed,
    failures,
    source: 'Openverse commercial-use image search; only CC0, Public Domain Mark, CC BY and CC BY-SA results are accepted.',
  });
}
