import type { Metadata, Viewport } from 'next';
import { Kantumruy_Pro } from 'next/font/google';
import { themes } from '@/lib/themes';
import { buildThemeScript } from '@/lib/theme-script';
import { getSiteUrl } from '@/lib/site-url';
import './globals.css';

const kantumruy = Kantumruy_Pro({
  subsets: ['khmer', 'latin'],
  weight: ['400', '700'],
  variable: '--font-kantumruy',
  display: 'swap',
});

const themeScript = buildThemeScript();

const description =
  'KhmerType is a typing speed test for the Khmer script. Practice and improve your Khmer keyboard typing skills.';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'KhmerType — ការប្រលងវាយអក្សរខ្មែរ',
  description,
  applicationName: 'KhmerType',
  keywords: ['Khmer typing', 'typing test', 'NiDA keyboard', 'វាយអក្សរខ្មែរ'],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'KhmerType — ការប្រលងវាយអក្សរខ្មែរ',
    description,
    type: 'website',
    locale: 'km_KH',
    siteName: 'KhmerType',
    url: '/',
  },
  twitter: {
    card: 'summary',
    title: 'KhmerType — ការប្រលងវាយអក្សរខ្មែរ',
    description,
  },
};

export const viewport: Viewport = {
  themeColor: [
    {
      media: '(prefers-color-scheme: dark)',
      color: themes['khmer-night']['--bg-primary'],
    },
    {
      media: '(prefers-color-scheme: light)',
      color: themes['lotus-light']['--bg-primary'],
    },
  ],
  colorScheme: 'dark light',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="km" suppressHydrationWarning>
      <head>
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        suppressHydrationWarning
        className={`${kantumruy.variable} font-khmer antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
