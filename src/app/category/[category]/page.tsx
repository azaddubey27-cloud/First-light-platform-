import type { Metadata } from 'next';
const siteUrl = 'https://first-light-platform.vercel.app';
export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const name = decodeURIComponent(category).replace(/-/g, ' ');
  const canonical = siteUrl + '/category/' + encodeURIComponent(name);
  const title = name + ' News';
  const description = 'Latest ' + name + ' news, reporting and explainers from First Light.';
  return { title, description, alternates: { canonical }, openGraph: { type: 'website', url: canonical, title: title + ' | First Light', description }, twitter: { card: 'summary', title: title + ' | First Light', description } };
}
import {notFound} from 'next/navigation';
import {createClient} from '@/lib/supabase/server';
import Link from 'next/link';
import {Header} from '@/components/Header';
export default async function CategoryPage({params,searchParams}:{params:Promise<{category:string}>;searchParams:Promise<{lang?:string}>}){const {category}=await params,p=await searchParams,hi=p.lang==='hi',name=decodeURIComponent(category).replace(/-/g,' '),db=await createClient();const {data}=await db.from('articles').select('id,title_en,title_hi,summary_en,summary_hi,slug,country,state,district,published_at').eq('status','published').ilike('category',name).order('published_at',{ascending:false}).limit(100);return <><Header locale={hi?'hi':'en'}/><main className="container district"><Link href="/explore">← Explore</Link><label>FIRST LIGHT · TOPIC</label><h1>{name}</h1>{data?.length?data.map(s=><article className="district-row" key={s.id}><small>{s.country||s.state||'NEWS'}{s.district?' · '+s.district:''}</small><h2><Link href={'/story/'+s.slug+'?lang='+(hi?'hi':'en')}>{hi&&s.title_hi?s.title_hi:s.title_en}</Link></h2><p>{hi&&s.summary_hi?s.summary_hi:s.summary_en}</p></article>):<p>No published stories in this topic yet. More topic-specific feeds are being added.</p>}</main></>;}