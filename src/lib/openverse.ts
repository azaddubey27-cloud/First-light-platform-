export type OpenverseImage = {
  image_url: string;
  image_credit: string;
  image_license: string;
  image_source_url: string;
  image_license_url: string;
};

const ALLOWED_COMMERCIAL_LICENSES = new Set(['cc0', 'pdm', 'by', 'by-sa']);

function stripHtml(value: unknown): string {
  return String(value || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
}

async function findCommonsImage(query: string): Promise<OpenverseImage | null> {
  const terms = query.replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).slice(0, 9).join(' ');
  if (!terms) return null;
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: 'filetype:bitmap ' + terms,
    gsrnamespace: '6',
    gsrlimit: '12',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: '1200',
    format: 'json',
    origin: '*',
  });
  try {
    const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params.toString(), {
      headers: { 'User-Agent': 'FirstLightNewsroom/1.2 (https://first-light-platform.vercel.app; editorial image attribution)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return null;
    const payload = await response.json();
    const pages = Object.values(payload.query?.pages || {}) as any[];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      const meta = info?.extmetadata || {};
      const licenseCode = stripHtml(meta.LicenseShortName?.value).toLowerCase();
      const licenseUrl = stripHtml(meta.LicenseUrl?.value);
      const allowed = licenseCode.includes('cc0') || licenseCode.includes('public domain') ||
        licenseCode.includes('cc by-sa') || licenseCode.includes('cc by ');
      const mediaUrl = info?.thumburl || info?.url;
      const sourceUrl = info?.descriptionurl;
      if (!allowed || !mediaUrl?.startsWith('https://') || !sourceUrl?.startsWith('https://')) continue;
      const creator = stripHtml(meta.Artist?.value) || 'Wikimedia Commons contributor';
      const licenseName = stripHtml(meta.LicenseShortName?.value) || 'Public domain';
      return {
        image_url: mediaUrl,
        image_credit: creator,
        image_license: licenseName,
        image_source_url: sourceUrl,
        image_license_url: licenseUrl.startsWith('https://') ? licenseUrl : 'https://commons.wikimedia.org/wiki/Commons:Licensing',
      };
    }
  } catch {}
  return null;
}

export async function findOpenverseImage(query: string): Promise<OpenverseImage | null> {
  const cleanQuery = query.replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
  if (!cleanQuery) return null;

  const params = new URLSearchParams({
    q: cleanQuery,
    license_type: 'commercial',
    mature: 'false',
    filter_dead: 'true',
    page_size: '10',
    size: 'large',
    aspect_ratio: 'wide',
  });

  try {
    const response = await fetch('https://api.openverse.org/v1/images/?' + params.toString(), {
      headers: { 'User-Agent': 'FirstLightNewsroom/1.2 (open-license image search)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok) {
      const payload = await response.json();
      const results = Array.isArray(payload.results) ? payload.results : [];
      const match = results.find((item: any) =>
        typeof item.url === 'string' && item.url.startsWith('https://') &&
        typeof item.foreign_landing_url === 'string' && item.foreign_landing_url.startsWith('https://') &&
        typeof item.license_url === 'string' && item.license_url.startsWith('https://') &&
        ALLOWED_COMMERCIAL_LICENSES.has(String(item.license || '').toLowerCase())
      );
      if (match) {
        const licenseCode = String(match.license).toLowerCase();
        const licenseName = licenseCode === 'cc0' ? 'CC0 1.0' :
          licenseCode === 'pdm' ? 'Public Domain Mark' :
          'CC BY' + (licenseCode === 'by-sa' ? '-SA' : '') + (match.license_version ? ' ' + match.license_version : '');
        return {
          image_url: match.url,
          image_credit: [match.title, match.creator ? 'by ' + match.creator : ''].filter(Boolean).join(' ') || 'Openverse contributor',
          image_license: licenseName,
          image_source_url: match.foreign_landing_url,
          image_license_url: match.license_url,
        };
      }
    }
  } catch {}

  // Openverse can return no results or throttle anonymous requests. Commons is a
  // second, independent catalogue with per-file licence metadata.
  return findCommonsImage(cleanQuery);
}

export function unsplashFallback(query = ''): OpenverseImage {
  const q = query.toLowerCase();
  const shared = [
    'photo-1504711434969-e33886168f5c',
    'photo-1495020689067-958852a7765e',
    'photo-1503694978374-8a2fa686963a',
    'photo-1497366754035-f200968a6e72',
    'photo-1486406146926-c627a92ad1ab',
    'photo-1524995997946-a1c2e315a42f',
    'photo-1516321318423-f06f85e504b3',
    'photo-1529107386315-e1a2ed48a620',
    'photo-1523580494863-6f3031224c94',
    'photo-1531058020387-3be344556be6',
    'photo-1500530855697-b586d89ba3ee',
    'photo-1488521787991-ed7bbaae773c',
    'photo-1497366811353-6870744d04b2',
    'photo-1497366216548-37526070297c',
    'photo-1497366754035-f200968a6e72',
    'photo-1521737711867-e3b97375f902',
    'photo-1522071820081-009f0129c71c',
    'photo-1556761175-b413da4baf72',
    'photo-1517248135467-4c7edcad34c4',
    'photo-1522202176988-66273c2fd55f',
    'photo-1524178232363-1fb2b075b655',
    'photo-1531482615713-2afd69097998',
    'photo-1516321497487-e288fb19713f',
    'photo-1523240795612-9a054b0db644',
    'photo-1532094349884-543bc11b234d',
    'photo-1530026405186-ed1f139313f8',
    'photo-1446776811953-b23d57bd21aa',
    'photo-1451187580459-43490279c0fa',
    'photo-1462331940025-496dfbfc7564',
    'photo-1461896836934-ffe607ba8211',
    'photo-1517649763962-0c623066013b',
    'photo-1470071459604-3b5ec3a7fe05',
    'photo-1441974231531-c6227db76b6e',
    'photo-1470252649378-9c29740c9fa8',
    'photo-1460925895917-afdab827c52f',
    'photo-1497366754035-f200968a6e72',
    'photo-1524504388940-b1c1722653e1',
    'photo-1492684223066-81342ee5ff30',
    'photo-1506157786151-b8491531f063',
    'photo-1517457373958-b7bdd4587205',
    'photo-1511795409834-ef04bbd61622',
    'photo-1511578314322-379afb476865',
    'photo-1505373877841-8d25f7d46678',
    'photo-1519389950473-47ba0277781c',
    'photo-1498050108023-c5249f4df085',
    'photo-1509062522246-3755977927d7',
    'photo-1500534623283-312aade485b7',
    'photo-1518837695005-2083093ee35b',
    'photo-1464822759023-fed622ff2c3b',
    'photo-1469474968028-56623f02e42e',
    'photo-1511497584788-876760111969',
    'photo-1497250681960-ef046c08a56e',
    'photo-1466611653911-95081537e5b7',
    'photo-1532996122724-e3c354a0b15b',
    'photo-1516937941344-00b4e0337589',
    'photo-1472396961693-142e6e269027',
    'photo-1500530855697-b586d89ba3ee',
    'photo-1520869562399-e772f042f856',
    'photo-1523995462485-3d171b5c8fa9',
    'photo-1507413245164-6160d8298b31',
    'photo-1485827404703-89b55fcc595e',
    'photo-1518770660439-4636190af475',
    'photo-1522071820081-009f0129c71c',
    'photo-1556761175-b413da4baf72',
    'photo-1521737711867-e3b97375f902',
    'photo-1523240795612-9a054b0db644',
    'photo-1527529482837-4698179dc6ce',
    'photo-1521412644187-c49fa049e84d',
    'photo-1497366216548-37526070297c',
    'photo-1500530855697-b586d89ba3ee',
    'photo-1469474968028-56623f02e42e'
  ];
  const groups: Record<string, string[]> = {
    space: ['photo-1446776811953-b23d57bd21aa', 'photo-1451187580459-43490279c0fa', 'photo-1462331940025-496dfbfc7564'],
    sports: ['photo-1461896836934-ffe607ba8211', 'photo-1517649763962-0c623066013b', 'photo-1521412644187-c49fa049e84d'],
    technology: ['photo-1516321318423-f06f85e504b3', 'photo-1518770660439-4636190af475', 'photo-1485827404703-89b55fcc595e'],
    science: ['photo-1532094349884-543bc11b234d', 'photo-1530026405186-ed1f139313f8', 'photo-1507413245164-6160d8298b31'],
    business: ['photo-1460925895917-afdab827c52f', 'photo-1486406146926-c627a92ad1ab', 'photo-1497366754035-f200968a6e72'],
    climate: ['photo-1470071459604-3b5ec3a7fe05', 'photo-1441974231531-c6227db76b6e', 'photo-1470252649378-9c29740c9fa8'],
    politics: ['photo-1529107386315-e1a2ed48a620', 'photo-1520869562399-e772f042f856', 'photo-1523995462485-3d171b5c8fa9'],
  };
  const key = /space|nasa|earth|planet|astronomy/.test(q) ? 'space' :
    /sport|football|cricket|tennis|olympic/.test(q) ? 'sports' :
    /technology|artificial intelligence|\\bai\\b|computer|digital/.test(q) ? 'technology' :
    /science|research|laboratory|medical/.test(q) ? 'science' :
    /business|economy|market|finance/.test(q) ? 'business' :
    /climate|environment|forest|wildlife|nature/.test(q) ? 'climate' :
    /politic|government|election|parliament|minister/.test(q) ? 'politics' : 'general';
  const choices = Array.from(new Set([...(groups[key] || []), ...shared]));
  const hash = [...q].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
  const image = choices[hash % choices.length];
  return {
    image_url: 'https://images.unsplash.com/' + image + '?w=1200&auto=format&fit=crop',
    image_credit: 'Illustrative stock image — Unsplash',
    image_license: 'Unsplash License',
    image_source_url: 'https://unsplash.com/license',
    image_license_url: 'https://unsplash.com/license',
  };
}
