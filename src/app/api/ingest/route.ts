import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { createClient } from '@supabase/supabase-js';
import { findOpenverseImage, unsplashFallback } from '@/lib/openverse';

export const runtime = 'nodejs';
export const maxDuration = 60;

const parser = new Parser({
  timeout: 8000,
  headers: {
    'User-Agent': 'FirstLightNewsBot/1.1 (+https://first-light-platform.vercel.app)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
  },
});


function classifyNews(title: string, source: string) {
 const t=title.toLowerCase(), s=source.toLowerCase();
 const rules:[RegExp,string][]=[
 [/\b(election|parliament|minister|government|congress|bjp|president|prime minister|policy|court|assembly|senate|trump|modi)\b/,'Politics'],
 [/\b(football|cricket|olympic|tennis|ipl|fifa|match|athlete|sport|championship)\b/,'Sports'],
 [/\b(nasa|space|moon|mars|artemis|satellite|rocket|astronaut|planet)\b/,'Space'],
 [/\b(ai|artificial intelligence|chatgpt|robot|chip|technology|cyber|software)\b/,'AI & Technology'],
 [/\b(science|research|scientist|discovery|biology|physics|climate study)\b/,'Science'],
 [/\b(business|market|economy|bank|trade|company|stock|inflation)\b/,'Business'],
 [/\b(climate|weather|flood|heatwave|wildfire|pollution|environment)\b/,'Climate'],
 [/\b(war|conflict|missile|ceasefire|military|army|attack|front line)\b/,'War & Conflict'],
 [/\b(astrology|horoscope|zodiac)\b/,'Astrology']
 ];
 const category=rules.find(([re])=>re.test(t))?.[1] || (s.includes('ambedkar nagar')?'India':s.includes('nasa')?'Space':s.includes('sport')?'Sports':s.includes('business')?'Business':s.includes('politic')?'Politics':s.includes('technology')?'AI & Technology':s.includes('science')?'Science':s.includes('astrology')?'Astrology':s.includes('thehindu')?'India':'World');
 const countries:[RegExp,string][]=[
 [/\b(united states|u\.s\.|us homeland|american|washington|trump)\b/,'United States'],
 [/\b(united kingdom|britain|british|london|uk)\b/,'United Kingdom'],
 [/\b(ukraine|kyiv)\b/,'Ukraine'],[/\b(russia|moscow|kremlin)\b/,'Russia'],
 [/\b(china|beijing|chinese)\b/,'China'],[/\b(israel|tel aviv)\b/,'Israel'],
 [/\b(palestin|gaza|west bank)\b/,'Palestine'],[/\b(iran|tehran)\b/,'Iran'],
 [/\b(pakistan|islamabad)\b/,'Pakistan'],[/\b(bangladesh|dhaka)\b/,'Bangladesh'],
 [/\b(nepal|kathmandu)\b/,'Nepal'],[/\b(japan|tokyo)\b/,'Japan'],
 [/\b(australia|sydney|canberra)\b/,'Australia'],[/\b(canada|ottawa)\b/,'Canada'],
 [/\b(kenya|nairobi)\b/,'Kenya'],[/\b(ethiopia|addis ababa)\b/,'Ethiopia'],
 [/\b(botswana|gaborone)\b/,'Botswana'],[/\b(libya|tripoli)\b/,'Libya']
 ];
 const country=countries.find(([re])=>re.test(t))?.[1] || (s.includes('international')?'International':s.includes('thehindu')||/\b(india|indian|delhi|mumbai|uttar pradesh|assam|haryana|visakhapatnam|chhattisgarh)\b/.test(t)?'India':'International');
 const stateRules:[RegExp,string][]=[
  [/\b(uttar pradesh|lucknow|varanasi|kanpur|prayagraj|gorakhpur|ayodhya|agra|meerut|ghaziabad|noida|ambedkar nagar|jaunpur|azamgarh|sultanpur)\b/,'Uttar Pradesh'],
  [/\b(delhi|new delhi)\b/,'Delhi'],[/\b(maharashtra|mumbai|pune|nagpur)\b/,'Maharashtra'],
  [/\b(bihar|patna|gaya|muzaffarpur)\b/,'Bihar'],[/\b(rajasthan|jaipur|jodhpur|udaipur)\b/,'Rajasthan'],
  [/\b(madhya pradesh|bhopal|indore|gwalior)\b/,'Madhya Pradesh'],[/\b(west bengal|kolkata)\b/,'West Bengal'],
  [/\b(tamil nadu|chennai|coimbatore)\b/,'Tamil Nadu'],[/\b(karnataka|bengaluru|bangalore)\b/,'Karnataka'],
  [/\b(telangana|hyderabad)\b/,'Telangana'],[/\b(gujarat|ahmedabad|surat)\b/,'Gujarat'],
  [/\b(haryana|gurugram|faridabad|hisar)\b/,'Haryana'],[/\b(assam|guwahati)\b/,'Assam'],
  [/\b(punjab|chandigarh|amritsar|ludhiana)\b/,'Punjab']
 ];
 const state=stateRules.find(([re])=>re.test(t))?.[1] || (s.includes('ambedkar nagar')||s.includes('lucknow')?'Uttar Pradesh':null);
 const districtRules:[RegExp,string][]=[
  [/\b(ambedkar nagar)\b/,'Ambedkar Nagar'],[/\b(lucknow)\b/,'Lucknow'],[/\b(varanasi)\b/,'Varanasi'],
  [/\b(kanpur)\b/,'Kanpur'],[/\b(prayagraj|allahabad)\b/,'Prayagraj'],[/\b(gorakhpur)\b/,'Gorakhpur'],
  [/\b(ayodhya|faizabad)\b/,'Ayodhya'],[/\b(agra)\b/,'Agra'],[/\b(meerut)\b/,'Meerut'],
  [/\b(ghaziabad)\b/,'Ghaziabad'],[/\b(noida)\b/,'Noida'],[/\b(jaunpur)\b/,'Jaunpur'],
  [/\b(azamgarh)\b/,'Azamgarh'],[/\b(sultanpur)\b/,'Sultanpur']
 ];
 const district=districtRules.find(([re])=>re.test(t))?.[1] || (s.includes('ambedkar nagar')?'Ambedkar Nagar':s.includes('lucknow')?'Lucknow':null);
 return {category,country,state,district};
}


const DEFAULT_TOPIC_FEEDS = [
 'https://feeds.bbci.co.uk/sport/rss.xml',
 'https://feeds.bbci.co.uk/news/business/rss.xml',
 'https://feeds.bbci.co.uk/news/politics/rss.xml',
 'https://feeds.bbci.co.uk/news/technology/rss.xml',
 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
 'https://www.thehindu.com/sport/feeder/default.rss',
 'https://www.thehindu.com/business/feeder/default.rss',
 'https://www.thehindu.com/sci-tech/science/feeder/default.rss',
 'https://www.thehindu.com/news/international/feeder/default.rss',
 'https://www.hindustantimes.com/feeds/rss/cities/lucknow-news/rssfeed.xml',
 'https://www.hindustantimes.com/feeds/rss/astrology/rssfeed.xml',
 'https://feeds.bbci.co.uk/news/world/asia/rss.xml',
 'https://feeds.bbci.co.uk/news/world/africa/rss.xml',
 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml',
 'https://www.amarujala.com/rss/ambedkar-nagar.xml'
];

type FeedResult = {
  feedUrl: string;
  feedName: string;
  items: any[];
  error?: string;
};

async function mapLimit<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const output = new Array<R>(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      output[index] = await task(items[index]);
    }
  }));
  return output;
}

async function ingest(req: Request) {
  const secret = process.env.CRON_SECRET || process.env.INGEST_SECRET;
  const expiresAt = process.env.FEED_IMPORT_EXPIRES_AT;
  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const supplied = bearer || req.headers.get('x-ingest-secret') || '';

  if (!secret || supplied !== secret) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!expiresAt || !Number.isFinite(Date.parse(expiresAt)) || Date.now() >= Date.parse(expiresAt)) {
    return NextResponse.json({ error: 'Temporary feed importer access has expired' }, { status: 410 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const feeds = [...new Set([...(process.env.NEWS_FEEDS || '').split(',').map((x) => x.trim()).filter(Boolean), ...DEFAULT_TOPIC_FEEDS])];
  if (!url || !key || !feeds.length) return NextResponse.json({ error: 'Feed configuration incomplete' }, { status: 503 });

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'x-ingest-secret': secret } },
  });

  const parsedFeeds: FeedResult[] = await Promise.all(feeds.map(async (feedUrl): Promise<FeedResult> => {
    try {
      const feed = await parser.parseURL(feedUrl);
      return { feedUrl, feedName: feedUrl.includes('amarujala.com/rss/ambedkar-nagar.xml') ? 'Amar Ujala · Ambedkar Nagar' : feed.title?.trim() || new URL(feedUrl).hostname.replace(/^www\./, ''), items: (feed.items || []).slice(0, 10) };
    } catch (error) {
      return { feedUrl, feedName: new URL(feedUrl).hostname, items: [], error: error instanceof Error ? error.message : 'Feed could not be read' };
    }
  }));

  let imported = 0;
  let skipped = 0;
  let withOpenLicensedImages = 0;
  const errors: { feed: string; error: string }[] = [];
  const sources: { feed: string; received: number; saved: number; withImages: number }[] = [];

  const jobs = parsedFeeds.flatMap((feed) => feed.items.map((item) => ({ feed, item })));
  const { data: existingRows } = await db.from('articles').select('source_url').not('source_url', 'is', null).order('created_at', { ascending: false }).limit(1000);
  const existingSourceUrls = new Set((existingRows || []).map((row: { source_url: string }) => row.source_url));
  const outcomes = await mapLimit(jobs, 5, async ({ feed, item }) => {
    const title = (item.title || '').trim().replace(/\s+/g, ' ');
    const sourceUrl = item.link?.trim();
    const summary = (item.contentSnippet || item.summary || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 500);
    let validSource = false;
    try {
      const parsed = new URL(sourceUrl || '');
      validSource = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {}
    if (!title || !validSource || !sourceUrl || summary.length < 35) return { feedUrl: feed.feedUrl, skipped: true, saved: false, openLicensed: false, error: null as string | null };
    if (existingSourceUrls.has(sourceUrl)) return { feedUrl: feed.feedUrl, skipped: true, saved: false, openLicensed: false, error: null as string | null };
    existingSourceUrls.add(sourceUrl);

    try {
      const slug = (item.guid || sourceUrl).toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(-80) || crypto.randomUUID();

      const openImage = await findOpenverseImage(title);
      const image = openImage || unsplashFallback(title);
      const tags = classifyNews(title, feed.feedName);
      const { error } = await db.from('articles').upsert({
        title_en: title.slice(0, 240),
        summary_en: summary,
        body_en: summary + '\n\nThis First Light brief is based on the publisher’s feed summary. Follow the linked source for full reporting.',
        slug,
        source_name: feed.feedName.slice(0, 160),
        source_url: sourceUrl,
        image_url: image.image_url,
        image_credit: image.image_credit,
        image_license: image.image_license,
        image_source_url: image.image_source_url,
        image_license_url: image.image_license_url,
        status: 'published',
        published_at: item.isoDate || item.pubDate || new Date().toISOString(),
        category: tags.category,
        country: tags.country,
        state: tags.state,
        district: tags.district,
        author_name: 'First Light News Desk',
      }, { onConflict: 'source_url' });

      if (error) throw new Error(error.message);
      return { feedUrl: feed.feedUrl, skipped: false, saved: true, openLicensed: Boolean(openImage), error: null as string | null };
    } catch (error) {
      return { feedUrl: feed.feedUrl, skipped: false, saved: false, openLicensed: false, error: error instanceof Error ? error.message : 'Article could not be saved' };
    }
  });

  for (const outcome of outcomes) {
    if (outcome.skipped) skipped++;
    if (outcome.saved) {
      imported++;
      if (outcome.openLicensed) withOpenLicensedImages++;
    }
    if (outcome.error) errors.push({ feed: outcome.feedUrl, error: outcome.error });
  }

  for (const feed of parsedFeeds) {
    const feedOutcomes = outcomes.filter((x) => x.feedUrl === feed.feedUrl);
    sources.push({
      feed: new URL(feed.feedUrl).hostname,
      received: feed.items.length,
      saved: feedOutcomes.filter((x) => x.saved).length,
      withImages: feedOutcomes.filter((x) => x.saved).length,
    });
    if (feed.error) errors.push({ feed: feed.feedUrl, error: feed.error });
  }

  return NextResponse.json({
    ok: errors.length === 0,
    imported,
    skipped,
    withOpenLicensedImages,
    sources,
    errors,
    expiresAt,
    notice: 'Publisher RSS images are not reused without permission. Photos use commercially reusable Openverse results with attribution, or clearly marked topic-matched illustrative Unsplash stock images.',
  });
}

export const GET = ingest;
export const POST = ingest;
