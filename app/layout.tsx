import type { Metadata } from 'next';
import { Kantumruy_Pro } from 'next/font/google';
import { themes } from '@/lib/themes';
import './globals.css';

const kantumruy = Kantumruy_Pro({
  subsets: ['khmer', 'latin'],
  weight: ['400', '700'],
  variable: '--font-kantumruy',
  display: 'swap',
});

const themeScript = `(function(){try{var s=localStorage.getItem('khmertype_settings');var parsed=s?JSON.parse(s):null;var theme=parsed&&parsed.theme?parsed.theme:'khmer-night';var themes=${JSON.stringify(themes)};document.documentElement.setAttribute('data-theme',theme);var vars=themes[theme]||themes['khmer-night'];for(var k in vars){document.documentElement.style.setProperty(k,vars[k]);}}catch(e){}})();`;

export const metadata: Metadata = {
  title: 'KhmerType — ការប្រលងវាយអក្សរខ្មែរ',
  description:
    'KhmerType is a typing speed test for the Khmer script. Practice and improve your Khmer keyboard typing skills.',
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
