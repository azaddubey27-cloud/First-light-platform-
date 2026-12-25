import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const siteUrl = 'https://first-light-platform.vercel.app';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: 'hourly', priority: 1 },
    { url: `${siteUrl}/explore`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteUrl}/game`, lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${siteUrl}/district`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    ...['about', 'advertise', 'contact', 'privacy', 'editorial-standards', 'newsletter'].map((path) => ({ url: `${siteUrl}/${path}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.5 })),
    ...['India', 'World', 'Politics', 'Sports', 'Science', 'Space', 'AI & Technology', 'Innovation', 'Business', 'Climate', 'War & Conflict', 'Trending', 'Astrology'].map((category) => ({
      url: `${siteUrl}/category/${encodeURIComponent(category)}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...['India', 'United States', 'United Kingdom', 'China', 'Russia', 'Pakistan', 'Ukraine', 'Israel', 'Palestine'].map((country) => ({
      url: `${siteUrl}/country/${encodeURIComponent(country)}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.6,
    })),
  ];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return staticPages;

  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db
      .from('articles')
      .select('slug,published_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(5000);

    if (error || !data) return staticPages;

    const articlePages: MetadataRoute.Sitemap = data.map((article) => ({
      url: `${siteUrl}/story/${encodeURIComponent(article.slug)}`,
      lastModified: article.published_at ? new Date(article.published_at) : now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
    return [...staticPages, ...articlePages];
  } catch {
    return staticPages;
  }
}
