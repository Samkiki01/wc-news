import type { Metadata } from 'next';
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL, getTheme } from '@/lib/constants';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { generateOrganizationJsonLd, generateWebSiteJsonLd } from '@/lib/seo';
import './globals.css';

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: '/' },
  openGraph: { type: 'website', locale: 'zh_CN', siteName: SITE_NAME, title: SITE_NAME, description: SITE_DESCRIPTION },
  twitter: { card: 'summary', title: SITE_NAME, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' } },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const t = getTheme();

  return (
    <html lang="zh-CN">
      <head>
        <meta name="google-site-verification" content="Jp6roB5TD8rcweKfGqZsBzCom6ulbaiW-MAw2KWYRZU" />
        <meta httpEquiv="X-Frame-Options" content="DENY" />
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className={`${t.bg} min-h-screen flex flex-col text-gray-900 antialiased`}>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateOrganizationJsonLd()) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateWebSiteJsonLd()) }} />
      </body>
    </html>
  );
}
