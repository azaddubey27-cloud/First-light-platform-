import type { Metadata } from 'next';
const siteUrl = 'https://first-light-platform.vercel.app';
export const metadata: Metadata = { title: 'Explore News by Topic and Country', description: 'Browse First Light reporting by topic, country, state and district.', alternates: { canonical: '/explore' }, openGraph: { type: 'website', url: siteUrl + '/explore', title: 'Explore News | First Light', description: 'Browse First Light reporting by topic, country, state and district.' }, twitter: { card: 'summary', title: 'Explore News | First Light', description: 'Browse First Light reporting by topic, country, state and district.' } };

import Link from 'next/link';
import {Header} from '@/components/Header';
import {createClient} from '@/lib/supabase/server';

const categories=['India','Politics','World','Sports','Science','Space','AI & Technology','Innovation','Astrology','Business','Climate','War & Conflict','Trending','District'];
const countries=['India','United States','United Kingdom','Ukraine','Russia','China','Israel','Palestine','Iran','Pakistan','Bangladesh','Nepal','Japan','Australia','Canada','Kenya','Ethiopia','Botswana','Libya','International'];

export default async function ExplorePage({searchParams}:{searchParams:Promise<{category?:string;country?:string;state?:string;district?:string;lang?:string}>}) {
 const p=await searchParams, hi=p.lang==='hi', db=await createClient();
 let q=db.from('articles').select('id,title_en,title_hi,summary_en,summary_hi,slug,category,country,state,district,published_at').eq('status','published').order('published_at',{ascending:false}).limit(100);
 if(p.category) q=q.eq('category',p.category);
 if(p.country) q=q.eq('country',p.country);
 if(p.state) q=q.eq('state',p.state);
 if(p.district) q=q.eq('district',p.district);
 const {data}=await q;
 const heading=p.district? (hi?'ज़िला: ':'District: ')+p.district : p.state? (hi?'राज्य: ':'State: ')+p.state : p.country? (hi?'देश: ':'Country: ')+p.country : p.category? (hi?'विषय: ':'Topic: ')+p.category : (hi?'खोजें और पढ़ें':'Explore the news');
 return <><Header locale={hi?'hi':'en'}/><main className="container district"><label>FIRST LIGHT · EXPLORE</label><h1>{heading}</h1><p className="explore-intro">{hi?'विषय, देश, राज्य और ज़िले के अनुसार खबरें पढ़ें।':'Browse published reporting by topic, country, state and district.'}</p>
 <section className="explore-section"><h2>{hi?'विषय':'Topics'}</h2><div className="explore-chips">{categories.map(x=><Link className={p.category===x?'active':''} key={x} href={'/category/'+encodeURIComponent(x)+'?lang='+(hi?'hi':'en')}>{x}</Link>)}</div></section>
 <section className="explore-section"><h2>{hi?'देश':'Countries'}</h2><div className="explore-chips">{countries.map(x=><Link className={p.country===x?'active':''} key={x} href={'/country/'+encodeURIComponent(x)+'?lang='+(hi?'hi':'en')}>{x}</Link>)}</div></section>
 <section className="explore-section"><h2>{hi?'राज्य और ज़िले':'Indian states & districts'}</h2><form className="explore-form" action="/explore"><input name="state" placeholder="State / राज्य" defaultValue={p.state||''}/><input name="district" placeholder="District / ज़िला" defaultValue={p.district||''}/><input type="hidden" name="lang" value={hi?'hi':'en'}/><button>Show news ↗</button></form></section>
 <section className="explore-results"><h2>{hi?'प्रकाशित खबरें':'Published stories'} <small>({data?.length||0})</small></h2>{data?.length?data.map(s=><article className="district-row" key={s.id}><label>{s.category||'NEWS'}{s.country?' · '+s.country:''}{s.state?' · '+s.state:''}{s.district?' · '+s.district:''}</label><h2><Link href={'/story/'+s.slug+'?lang='+(hi?'hi':'en')}>{hi&&s.title_hi?s.title_hi:s.title_en}</Link></h2><p>{hi&&s.summary_hi?s.summary_hi:s.summary_en}</p></article>):<p>No published stories match this selection yet. Choose another topic or country.</p>}</section>
 </main></>;
}