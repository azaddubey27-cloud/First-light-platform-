import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'News Videos and Clips',
  description: 'Watch selected news video clips from verified publisher channels, embedded from their original platforms.',
  alternates: { canonical: '/videos' },
};

function youtubeId(value: string) {
  try {
    const url = new URL(value);
    if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0];
    if (url.hostname.endsWith('youtube.com')) {
      if (url.pathname === '/watch') return url.searchParams.get('v');
      const parts = url.pathname.split('/');
      if (['embed', 'shorts', 'live'].includes(parts[1])) return parts[2] || null;
    }
  } catch {}
  return null;
}

export default async function VideosPage({searchParams}:{searchParams:Promise<{lang?:string}>}) {
  const p=await searchParams,hi=p.lang==='hi',db=await createClient();
  const {data,error}=await db.from('videos').select('id,title_en,title_hi,description,video_url,source_name,created_at').eq('status','published').order('created_at',{ascending:false}).limit(30);
  const clips=(data||[]).map(v=>({...v,embedId:youtubeId(v.video_url)})).filter(v=>v.embedId);
  return <><Header locale={hi?'hi':'en'}/><main className="container videos-page"><Link href="/">← First Light</Link><div className="category-heading"><label>FIRST LIGHT · WATCH</label><h1>{hi?'समाचार वीडियो':'News videos & clips'}</h1><p>{hi?'मूल प्रकाशक के आधिकारिक वीडियो यहाँ एम्बेड किए गए हैं।':'Selected clips are embedded from the original publisher channels. Videos remain hosted by their publishers.'}</p></div>
  {error?<p>Videos could not be loaded. Please refresh.</p>:clips.length?<div className="video-grid">{clips.map(v=><article className="video-card" key={v.id}><div className="video-frame"><iframe src={'https://www.youtube-nocookie.com/embed/'+v.embedId} title={hi&&v.title_hi?v.title_hi:v.title_en} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div><div className="video-copy"><small>{v.source_name||'Original publisher'}</small><h2>{hi&&v.title_hi?v.title_hi:v.title_en}</h2><p>{v.description}</p><a href={v.video_url} target="_blank" rel="noreferrer">Watch on original channel ↗</a></div></article>)}</div>:<p className="category-empty">{hi?'अभी कोई वीडियो उपलब्ध नहीं है।':'No clips are published yet. Check back soon.'}</p>}
  </main></>;
}
