import React from 'react';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { WishlistView } from '@/components/WishlistView';

export async function generateMetadata({ params }: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) return {};
  const locale = raw;
  const dict = getDictionary(locale);
  return pageMetadata({
    locale, path: '/wishlist',
    title: `${dict.wishlist.title} — TAWIOS`,
    description: dict.wishlist.subtitle, noIndex: true,
  });
}

export default async function WishlistPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return <WishlistView locale={locale} dict={dict} />;
}

