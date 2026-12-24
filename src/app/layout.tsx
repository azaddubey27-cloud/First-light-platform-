import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title:'First Light | News, ideas & perspectives', description:'Trusted news from your district to the world. Hindi and English coverage from First Light.', metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000') };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
