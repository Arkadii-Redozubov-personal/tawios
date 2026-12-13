import React from 'react';
import type { Metadata } from 'next';
import { absoluteUrl, pageMetadata, serializeJsonLd } from '@/lib/seo';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { HomeView } from '@/components/HomeView';

export async function generateMetadata({ params }: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) return {};
  const locale = raw;
  const dict = getDictionary(locale);
  return pageMetadata({
    locale, path: '',
    title: dict.meta.homeTitle,
    description: dict.meta.homeDescription,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  const organizationId = absoluteUrl('/#organization');
  const structuredData = [
    {
      '@context': 'https://schema.org', '@type': 'Organization',
      '@id': organizationId, name: 'TAWIOS', url: absoluteUrl('/'),
      logo: absoluteUrl('/images/brand/tawios-logo.webp'),
      sameAs: ['https://www.instagram.com/_tawios_/'],
    },
    {
      '@context': 'https://schema.org', '@type': 'WebSite',
      '@id': absoluteUrl('/#website'), name: 'TAWIOS', url: absoluteUrl('/'),
      inLanguage: ['uk', 'en', 'pl', 'de'], publisher: { '@id': organizationId },
    },
  ];
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
    <HomeView locale={locale} dict={dict} />
  </>;
}

