import type { Metadata } from 'next';
import { SiteDocument } from '@/components/SiteDocument';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { getSiteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: 'TAWIOS — Handcrafted Textile Bags',
  robots: { index: false, follow: true },
};

export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument locale={DEFAULT_LOCALE}>{children}</SiteDocument>;
}
