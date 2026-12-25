import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Header } from '@/components/Header';
import { ArticleComments } from '@/components/ArticleComments';

const siteUrl = 'https://first-light-platform.vercel.app';

export async function generateMetadata({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const hi = query.lang === 'hi';
  const db = await createClient();
  const { data } = await db.from('articles').select('title_en,title_hi,summary_en,summary_hi,image_url').eq('slug', slug).eq('status', 'published').single();
  if (!data) return { title: 'Story not found', robots: { index: false, follow: false } };
  const title = hi && data.title_hi ? data.title_hi : data.title_en;
  const description = (hi && data.summary_hi ? data.summary_hi : data.summary_en) || 'Read the latest reporting and context from First Light.';
  const canonical = siteUrl + '/story/' + encodeURIComponent(slug);
  const images = data.image_url ? [data.image_url] : [];
  return { title, description, alternates: { canonical }, openGraph: { type: 'article', url: canonical, title, description, images }, twitter: { card: 'summary_large_image', title, description, images } };
}

export default async function StoryPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}) {
  const {slug}=await params, p=await searchParams, hi=p.lang==='hi';
  const db=await createClient();
  const {data}=await db.from('articles').select('*').eq('slug',slug).eq('status','published').single();
  if(!data) notFound();
  const title=hi&&data.title_hi?data.title_hi:data.title_en;
  const summary=hi&&data.summary_hi?data.summary_hi:data.summary_en;
  const body=hi&&data.body_hi?data.body_hi:data.body_en;
  const canonical=siteUrl+'/story/'+encodeURIComponent(slug);
  const structuredData={
    '@context':'https://schema.org',
    '@type':'NewsArticle',
    headline:title,
    description:summary||'News and reporting from First Light.',
    datePublished:data.published_at||undefined,
    dateModified:data.updated_at||data.published_at||undefined,
    author:{'@type':'Organization',name:data.author_name||'First Light News Desk'},
    publisher:{'@type':'NewsMediaOrganization',name:'First Light',url:siteUrl},
    mainEntityOfPage:canonical,
    articleSection:data.category||'News',
    inLanguage:hi?'hi-IN':'en-IN',
    image:data.image_url?[data.image_url]:undefined,
    isAccessibleForFree:true
  };
  const jsonLd=JSON.stringify(structuredData).replace(/</g,'\\u003c');
  return <><Header locale={hi?'hi':'en'}/><main className="container article"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd}}/><Link href="/">← First Light</Link><label>{data.category||'NEWS'} · {data.state||'INDIA'} {data.district?'· '+data.district:''}</label><h1>{title}</h1>{data.image_url&&<figure className="article-hero-figure"><img className="article-hero-image" src={data.image_url} alt={title}/>{data.image_credit&&<figcaption><a href={data.image_source_url||"https://unsplash.com/license"} target="_blank" rel="noreferrer">{data.image_credit}</a> · <a href={data.image_license_url||"https://unsplash.com/license"} target="_blank" rel="noreferrer">{data.image_license}</a></figcaption>}</figure>}<p className="dek">{summary}</p><small>By {data.author_name||'First Light Desk'} · Editor-in-Chief: Azad Dubey · {data.published_at?new Date(data.published_at).toLocaleDateString():''}</small><hr/><div className="article-body">{body?.split('\\n').map((x:string,i:number)=><p key={i}>{x}</p>)}</div><section className="article-game"><div className="article-game-heading"><label>FIRST LIGHT ARCADE</label><h2>Take a quick break: Dog Dash</h2><p>Play right here without leaving your story. Dodge road obstacles, collect coins and beat your high score.</p></div><iframe src="/game/embed" title="Dog Dash endless runner game" loading="lazy" allow="fullscreen" /></section>{data.source_url&&<p className="source">Reporting/source: <a href={data.source_url} target="_blank" rel="noreferrer">{data.source_name||'Original source'} ↗</a></p>}<ArticleComments articleId={data.id} locale={hi?'hi':'en'}/></main></>;
}