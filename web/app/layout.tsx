import type { Metadata, Viewport } from 'next';
import { description, siteUrl } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: { default: 'Matchroom — Play Backgammon', template: '%s | Matchroom' },
  description,
  applicationName: 'Matchroom',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Matchroom', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch.png' },
  openGraph: {
    siteName: 'Matchroom',
    title: 'Matchroom — Play Backgammon',
    description,
    type: 'website',
    ...(siteUrl ? { images: [{ url: '/social.png', width: 1200, height: 630, alt: 'Matchroom backgammon board' }] } : {}),
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#171410',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Matchroom Backgammon',
    applicationCategory: 'GameApplication',
    operatingSystem: 'Web browser',
    description,
    ...(siteUrl ? { url: siteUrl } : {}),
  };
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }} />
        {children}
      </body>
    </html>
  );

}
