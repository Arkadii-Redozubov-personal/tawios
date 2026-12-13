import { Bona_Nova, Manrope } from 'next/font/google';
import '@/styles/globals.css';
import { StoreProvider } from '@/components/StoreProvider';
import type { Locale, StoreBackend, StoreSnapshot } from '@/lib/types';
import { FirebaseAuthProvider } from './FirebaseAuthProvider';

const bonaNova = Bona_Nova({
  subsets: ['latin', 'latin-ext', 'cyrillic'], weight: ['400', '700'],
  style: ['normal', 'italic'], variable: '--font-bona-nova', display: 'swap',
});
const manrope = Manrope({
  subsets: ['latin', 'latin-ext', 'cyrillic'], weight: ['400', '500', '600', '700'],
  variable: '--font-manrope', display: 'swap',
});

export function SiteDocument({ locale, children, store, backend = 'demo' }: {
  locale: Locale; children: React.ReactNode; store?: StoreSnapshot; backend?: StoreBackend;
}) {
  return (
    <html lang={locale} className={`${bonaNova.variable} ${manrope.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-[#111111]">
        <FirebaseAuthProvider enabled={backend === 'firebase'}>
          <StoreProvider initialSnapshot={store} backend={backend}>{children}</StoreProvider>
        </FirebaseAuthProvider>
      </body>
    </html>
  );
}
