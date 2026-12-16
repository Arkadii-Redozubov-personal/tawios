import localFont from 'next/font/local';
import '@/styles/globals.css';
import { StoreProvider } from '@/components/StoreProvider';
import type { Locale, StoreBackend, StoreSnapshot } from '@/lib/types';
import { FirebaseAuthProvider } from './FirebaseAuthProvider';

const bonaNova = localFont({
  src: [
    { path: '../styles/fonts/BonaNova-Regular.woff2', weight: '400', style: 'normal' },
    { path: '../styles/fonts/BonaNova-Bold.woff2', weight: '700', style: 'normal' },
    { path: '../styles/fonts/BonaNova-Italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-bona-nova', display: 'swap',
});
const manrope = localFont({
  src: '../styles/fonts/Manrope-Variable.woff2', weight: '200 800',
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
