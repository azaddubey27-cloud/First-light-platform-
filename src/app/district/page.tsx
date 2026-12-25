import type { Metadata } from 'next';
const siteUrl = 'https://first-light-platform.vercel.app';
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ state?: string; district?: string; lang?: string }> }): Promise<Metadata> {
  const p = await searchParams;
  const state = p.state || 'Uttar Pradesh';
  const district = p.district || 'Ambedkar Nagar';
  const title = 'News from ' + district + ', ' + state;
  const description = 'Local news and district-level reporting from ' + district + ', ' + state + ' on First Light.';
  const canonical = siteUrl + '/district?state=' + encodeURIComponent(state) + '&district=' + encodeURIComponent(district);
  return { title, description, alternates: { canonical }, openGraph: { type: 'website', url: canonical, title: title + ' | First Light', description }, twitter: { card: 'summary', title: title + ' | First Light', description } };
}

import {createClient} from '@/lib/supabase/server';import Link from 'next/link';import {Header} from '@/components/Header';
export default async function District({searchParams}:{searchParams:Promise<{state?:string;district?:string;lang?:string}>}){const p=await searchParams,hi=p.lang==='hi',state=p.state||'Uttar Pradesh',district=p.district||'Ambedkar Nagar',db=await createClient();let q=db.from('articles').select('title_en,title_hi,slug,summary_en,summary_hi,published_at').eq('status','published').eq('state',state).eq('district',district).order('published_at',{ascending:false});const {data}=await q;return <><Header locale={hi?'hi':'en'}/><main className="container district"><label>LOCAL NEWS · {state.toUpperCase()}</label><h1>{hi?district+' की खबरें':'News from '+district}</h1><form><input name="state" defaultValue={state} placeholder="State"/><input name="district" defaultValue={district} placeholder="District"/><input type="hidden" name="lang" value={hi?'hi':'en'}/><button>Show edition</button></form>{data?.length?data.map((s:any)=><article className="district-row" key={s.slug}><h2><Link href={`/story/${s.slug}?lang=${hi?'hi':'en'}`}>{hi&&s.title_hi?s.title_hi:s.title_en}</Link></h2><p>{hi&&s.summary_hi?s.summary_hi:s.summary_en}</p></article>):<p>No local articles published yet. Newsroom editors can tag stories with this state and district.</p>}</main></>}
