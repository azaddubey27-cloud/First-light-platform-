import './globals.css';
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';

const siteUrl = 'https://first-light-platform.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'First Light | Independent News, Ideas & Perspectives',
    template: '%s | First Light',
  },
  description: 'First Light brings trusted Hindi and English news from your district to India and the world. Read independent reporting, explainers, opinions, science, sports and technology.',
  applicationName: 'First Light',
  verification: { google: 'K6Zf9KbvMaZ3ggi3MI-uYTjwXwuUIergRTL3bX2C4TE' },
  keywords: ['First Light', 'First Light News', 'Hindi news', 'English news', 'India news', 'district news', 'world news', 'breaking news', 'independent journalism'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName: 'First Light',
    title: 'First Light | Independent News, Ideas & Perspectives',
    description: 'Trusted Hindi and English news from your district to the world.',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'First Light | Independent News, Ideas & Perspectives',
    description: 'Trusted Hindi and English news from your district to the world.',
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'NewsMediaOrganization',
      name: 'First Light',
      url: siteUrl,
      description: 'Independent bilingual Hindi and English news, reporting and explainers from India and around the world.',
      email: 'azaddubey27@gmail.com',
      publishingPrinciples: `${siteUrl}/editorial-standards`,
      privacyPolicy: `${siteUrl}/privacy`,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'editorial and general enquiries',
        email: 'azaddubey27@gmail.com',
        url: `${siteUrl}/contact`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'First Light',
      url: siteUrl,
      inLanguage: ['en-IN', 'hi-IN'],
    },
  ];

  return <html lang="en"><body>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    {children}
    <Analytics />
  </body></html>;
}
