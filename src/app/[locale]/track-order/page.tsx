import React from 'react';
import type { Metadata } from 'next';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { TrackOrderView } from '@/components/TrackOrderView';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);
  return {
    title: `${dict.trackOrder.title} — TAWIOS`,
    description: dict.trackOrder.subtitle,
    alternates: {
      canonical: `/${locale}/track-order`,
      languages: {
        uk: '/uk/track-order',
        en: '/en/track-order',
        pl: '/pl/track-order',
        de: '/de/track-order',
      },
    },
  };
}

export default async function TrackOrderPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return <TrackOrderView locale={locale} dict={dict} />;
}

