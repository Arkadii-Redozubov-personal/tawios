import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale, LOCALES } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { DemoBanner } from '@/components/DemoBanner';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { SiteDocument } from '@/components/SiteDocument';
import { getSiteUrl, isSiteIndexable } from '@/lib/seo';
import { BackToTop } from '@/components/BackToTop';
import { getDemoSnapshot, getPublicStore } from '@/server/store-repository';
import { getStoreBackend } from '@/server/firebase/admin';

export async function generateStaticParams() {
  if (getStoreBackend() === 'firebase') return [];
  return LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: 'TAWIOS — Handcrafted Textile Bags',
  robots: { index: isSiteIndexable(), follow: true },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const store = getStoreBackend() === 'demo' ? getDemoSnapshot() : await getPublicStore();

  return (
    <SiteDocument locale={locale} store={store} backend={getStoreBackend()}>
      <DemoBanner locale={locale} dict={dict} />
      <Header locale={locale} dict={dict} />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} dict={dict} />
      <CartDrawer locale={locale} dict={dict} />
      <BackToTop />
    </SiteDocument>
  );
}

