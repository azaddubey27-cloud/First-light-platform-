import type { Metadata } from 'next';
const siteUrl = 'https://first-light-platform.vercel.app';
export async function generateMetadata({ params }: { params: Promise<{ country: string }> }): Promise<Metadata> {
  const { country } = await params;
  const name = decodeURIComponent(country).replace(/-/g, ' ');
  const canonical = siteUrl + '/country/' + encodeURIComponent(name);
  const title = name + ' News';
  const description = 'Latest news and reporting from ' + name + ', with context from First Light.';
  return { title, description, alternates: { canonical }, openGraph: { type: 'website', url: canonical, title: title + ' | First Light', description }, twitter: { card: 'summary', title: title + ' | First Light', description } };
}
import {createClient} from '@/lib/supabase/server';
import Link from 'next/link';
import {Header} from '@/components/Header';
export default async function CountryPage({params,searchParams}:{params:Promise<{country:string}>;searchParams:Promise<{lang?:string}>}){const {country}=await params,p=await searchParams,hi=p.lang==='hi',name=decodeURIComponent(country).replace(/-/g,' '),db=await createClient();const {data}=await db.from('articles').select('id,title_en,title_hi,summary_en,summary_hi,slug,category,state,district,published_at').eq('status','published').ilike('country',name).order('published_at',{ascending:false}).limit(100);return <><Header locale={hi?'hi':'en'}/><main className="container district"><Link href="/explore">← Explore</Link><label>FIRST LIGHT · COUNTRY EDITION</label><h1>{name}</h1>{data?.length?data.map(s=><article className="district-row" key={s.id}><small>{s.category||'NEWS'}{s.state?' · '+s.state:''}{s.district?' · '+s.district:''}</small><h2><Link href={'/story/'+s.slug+'?lang='+(hi?'hi':'en')}>{hi&&s.title_hi?s.title_hi:s.title_en}</Link></h2><p>{hi&&s.summary_hi?s.summary_hi:s.summary_en}</p></article>):<p>No published stories tagged to {name} yet. Explore other editions below. <Link href="/explore">Explore topics and countries ↗</Link></p>}</main></>;}