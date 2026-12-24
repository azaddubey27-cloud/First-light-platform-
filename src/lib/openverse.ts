export type OpenverseImage = {
  image_url: string;
  image_credit: string;
  image_license: string;
  image_source_url: string;
  image_license_url: string;
};

const ALLOWED_COMMERCIAL_LICENSES = new Set(['cc0', 'pdm', 'by', 'by-sa']);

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
      headers: { 'User-Agent': 'FirstLightNewsroom/1.0 (open-license image search)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return null;

    const payload = await response.json();
    const results = Array.isArray(payload.results) ? payload.results : [];
    const match = results.find((item: any) =>
      typeof item.url === 'string' &&
      item.url.startsWith('https://') &&
      typeof item.foreign_landing_url === 'string' &&
      item.foreign_landing_url.startsWith('https://') &&
      typeof item.license_url === 'string' &&
      item.license_url.startsWith('https://') &&
      ALLOWED_COMMERCIAL_LICENSES.has(String(item.license || '').toLowerCase())
    );

    if (!match) return null;
    const licenseCode = String(match.license).toLowerCase();
    const licenseName = licenseCode === 'cc0' ? 'CC0 1.0' :
      licenseCode === 'pdm' ? 'Public Domain Mark' :
      'CC BY' + (licenseCode === 'by-sa' ? '-SA' : '') + (match.license_version ? ' ' + match.license_version : '');

    return {
      image_url: match.url,
      image_credit: [match.title, match.creator ? 'by ' + match.creator : ''].filter(Boolean).join(' '),
      image_license: licenseName,
      image_source_url: match.foreign_landing_url,
      image_license_url: match.license_url,
    };
  } catch {
    return null;
  }
}

export function unsplashFallback(): OpenverseImage {
  return {
    image_url: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1200&auto=format&fit=crop',
    image_credit: 'Illustrative stock image — Unsplash',
    image_license: 'Unsplash License',
    image_source_url: 'https://unsplash.com/license',
    image_license_url: 'https://unsplash.com/license',
  };
}
