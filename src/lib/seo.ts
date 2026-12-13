import type { Metadata } from 'next';
import { DEFAULT_LOCALE, LOCALES, LOCALE_META } from '@/i18n/config';
import { resolveTranslation } from '@/i18n';
import type { Locale, Product } from '@/lib/types';

/** The planned public origin; never derive canonical URLs from request headers. */
export function getSiteUrl(): URL {
  const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://tawios.pl');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('NEXT_PUBLIC_SITE_URL must be an HTTP(S) origin without a path, credentials, query or fragment.');
  }
  return url;
}

/** Keep the current demo out of search until the owner enables the public launch. */
export function isSiteIndexable(): boolean {
  return process.env.SITE_INDEXABLE === 'true';
}

export function absoluteUrl(path: string): string {
  return new URL(path, getSiteUrl()).toString();
}

export function localizedAlternates(path = ''): Record<string, string> {
  return Object.fromEntries([
    ...LOCALES.map((locale) => [locale, absoluteUrl(`/${locale}${path}`)]),
    ['x-default', absoluteUrl(`/${DEFAULT_LOCALE}${path}`)],
  ]);
}

export function pageMetadata({ locale, path = '', title, description, image, noIndex = false }: {
  locale: Locale;
  path?: string;
  title: string;
  description: string;
  image?: { url: string; alt: string; width?: number; height?: number };
  noIndex?: boolean;
}): Metadata {
  const url = absoluteUrl(`/${locale}${path}`);
  const socialImage = image ?? {
    url: '/images/hero/hero-campaign-1.webp',
    alt: 'TAWIOS — handcrafted textile bags',
  };
  const images = [{ ...socialImage, url: absoluteUrl(socialImage.url) }];
  const index = isSiteIndexable() && !noIndex;
  return {
    title,
    description,
    alternates: { canonical: url, languages: localizedAlternates(path) },
    robots: { index, follow: true, ...(index ? { 'max-image-preview': 'large' as const } : {}) },
    openGraph: {
      title, description, url, siteName: 'TAWIOS', type: 'website', images,
      locale: LOCALE_META[locale].intlLocale.replace('-', '_'),
      alternateLocale: LOCALES.filter((l) => l !== locale)
        .map((l) => LOCALE_META[l].intlLocale.replace('-', '_')),
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export function productStructuredData(product: Product, locale: Locale) {
  const url = absoluteUrl(`/${locale}/product/${product.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    url,
    name: resolveTranslation(product.name, locale),
    description: resolveTranslation(product.shortDescription, locale),
    brand: { '@type': 'Brand', name: 'TAWIOS' },
    image: [...new Set(product.variants.flatMap((v) => v.images.map((i) => absoluteUrl(i.url))))],
    // Demo prices and simulated stock are not real merchant offers.
    // Add Offer data only when a production catalog and checkout are connected.
  };
}

/** Prevent stored copy from closing a JSON-LD script element. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
