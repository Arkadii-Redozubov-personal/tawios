import React from 'react';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { ShopCatalogView } from '@/components/ShopCatalogView';

// These pages read searchParams and must never use on-demand static rendering.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) return {};
  const locale = raw;
  const dict = getDictionary(locale);
  return pageMetadata({
    locale, path: '/shop',
    title: `${dict.shop.title} — TAWIOS`,
    description: dict.shop.subtitle,
  });
}

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; collection?: string }>;
}) {
  const { locale: raw } = await params;
  const { category, collection } = await searchParams;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return (
    <ShopCatalogView
      locale={locale}
      dict={dict}
      initialCategory={category}
      initialCollection={collection}
    />
  );
}
