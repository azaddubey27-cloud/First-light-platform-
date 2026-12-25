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
import {createClient} from '@/lib/supabase/server';
import Link from 'next/link';
import {Header} from '@/components/Header';
export default async function CategoryPage({params,searchParams}:{params:Promise<{category:string}>;searchParams:Promise<{lang?:string}>}) {
  const {category}=await params,p=await searchParams,hi=p.lang==='hi',name=decodeURIComponent(category).replace(/-/g,' '),db=await createClient();
  const {data,error}=await db.from('articles').select('id,title_en,title_hi,summary_en,summary_hi,slug,country,state,district,published_at,image_url,image_credit,image_license,image_source_url,image_license_url,source_name,source_url').eq('status','published').ilike('category',name).order('published_at',{ascending:false}).limit(100);
  const stories=data||[];
  return <><Header locale={hi?'hi':'en'}/><main className="container category-page"><Link href="/explore">← Explore topics</Link><div className="category-heading"><label>FIRST LIGHT · TOPIC</label><h1>{name}</h1><p>{hi?name+' की ताज़ा खबरें, रिपोर्ट और विश्लेषण।':'The latest '+name+' reporting, updates and explainers from First Light.'}</p><small>{stories.length} {hi?'प्रकाशित खबरें':'published stories'}</small></div>
  {error?<p>Stories could not be loaded right now. Please refresh.</p>:stories.length?<div className="category-story-grid">{stories.map(s=><article className="category-story-card" key={s.id}><Link className="category-story-image" href={'/story/'+s.slug+'?lang='+(hi?'hi':'en')}>{s.image_url?<img src={s.image_url} alt={hi&&s.title_hi?s.title_hi:s.title_en} loading="lazy"/>:<span>FIRST LIGHT</span>}</Link>{s.image_credit&&<small className="category-image-credit"><a href={s.image_source_url||s.image_license_url||'#'} target="_blank" rel="noreferrer">{s.image_credit} · {s.image_license||'Image licence'}</a></small>}<div className="category-story-copy"><small>{s.country||s.state||'NEWS'}{s.district?' · '+s.district:''}</small><h2><Link href={'/story/'+s.slug+'?lang='+(hi?'hi':'en')}>{hi&&s.title_hi?s.title_hi:s.title_en}</Link></h2><p>{hi&&s.summary_hi?s.summary_hi:s.summary_en}</p>{s.source_url&&<a className="category-source" href={s.source_url} target="_blank" rel="noreferrer">{hi?'मूल स्रोत':'Source report'}: {s.source_name||'Publisher'} ↗</a>}<time>{s.published_at?new Date(s.published_at).toLocaleDateString(hi?'hi-IN':'en-IN'):'Recently'}</time></div></article>)}</div>:<p className="category-empty">{hi?'इस विषय पर अभी कोई प्रकाशित खबर नहीं है।':'No published stories in this topic yet. New verified stories will appear here as the feed updates.'}</p>}
  </main></>;
}