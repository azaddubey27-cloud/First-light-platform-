'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
export function Header({ locale }: {locale:'en'|'hi'}) {
 const router=useRouter(), path=usePathname();
 function switchLocale(next:'en'|'hi'){router.push(`${path}?lang=${next}`)}
 return <><div className="topbar"><div className="container topbar-in"><span>INDEPENDENT JOURNALISM · INDIA & THE WORLD</span><span>INDIA EDITION &nbsp;·&nbsp; {new Date().toLocaleDateString(locale==='hi'?'hi-IN':'en-IN',{day:'numeric',month:'long',year:'numeric'})}</span></div></div><header className="container masthead"><Link href="/" className="brand"><b>✦ FIRST<span>LIGHT</span></b><small>NEWS · IDEAS · PERSPECTIVES</small></Link><div className="mast-center">THE DAY, CLEARLY TOLD.</div><div className="header-actions"><button onClick={()=>switchLocale(locale==='en'?'hi':'en')} className="lang">{locale==='en'?'हिन्दी':'English'}</button><Link href="/admin" className="admin-link">Newsroom ↗</Link></div></header><nav className="nav"><div className="container nav-in"><Link href="/"> {locale==='en'?'Top stories':'मुख्य खबरें'}</Link><Link href="/district">{locale==='en'?'Your district':'आपका ज़िला'}</Link><Link href="/country/India">{locale==='en'?'India':'भारत'}</Link><Link href="/category/World">{locale==='en'?'World':'दुनिया'}</Link><Link href="/explore?category=Videos">{locale==='en'?'Videos':'वीडियो'}</Link><Link href="/explore?category=Public%20Opinion">{locale==='en'?'Opinion':'जनमत'}</Link><Link href="/explore">{locale==='en'?'Explore':'विषय'}</Link></div></nav></>;
}
