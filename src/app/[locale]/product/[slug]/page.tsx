import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { absoluteUrl, pageMetadata, productStructuredData, serializeJsonLd } from '@/lib/seo';
import { getLocalizedProductCopy, getProductBySlug, getPublishedProducts } from '@/server/services/catalog-service';
import { ProductDetailView } from '@/components/ProductDetailView';
import { getServerStore } from '@/server/store-repository';
import { getStoreBackend } from '@/server/firebase/admin';
import { getProductCollection } from '@/lib/collections';

// These pages read searchParams and must never use on-demand static rendering.
export const dynamic = 'force-dynamic';

export async function generateStaticParams() {
  if (getStoreBackend() === 'firebase') return [];
  return getPublishedProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const product = getProductBySlug(slug, (await getServerStore()).products);
  if (!product) return {};

  const copy = getLocalizedProductCopy(product, locale);
  const firstImage = product.variants.flatMap((v) => v.images)[0];
  return pageMetadata({
    locale, path: `/product/${slug}`,
    title: copy.seoTitle.includes('TAWIOS') ? copy.seoTitle : `${copy.seoTitle} — TAWIOS`,
    description: copy.seoDescription,
    noIndex: product.previewOnly,
    image: firstImage ? { url: firstImage.url, alt: copy.name,
      width: firstImage.width, height: firstImage.height } : undefined,
  });
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ color?: string; view?: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const { color, view } = await searchParams;
  const dict = getDictionary(locale);

  const product = getProductBySlug(slug, (await getServerStore()).products);
  if (!product) {
    notFound();
  }

  const copy = getLocalizedProductCopy(product, locale);
  const jsonLd = productStructuredData(product, locale);
  const collection = getProductCollection(product);

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: dict.product.breadcrumbHome,
        item: absoluteUrl(`/${locale}`),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: dict.product.breadcrumbShop,
        item: absoluteUrl(`/${locale}/shop`),
      },
      ...(collection ? [{
        '@type': 'ListItem',
        position: 3,
        name: collection.toUpperCase(),
        item: absoluteUrl(`/${locale}/shop/${collection}`),
      }] : []),
      {
        '@type': 'ListItem',
        position: collection ? 4 : 3,
        name: copy.name,
        item: absoluteUrl(`/${locale}/product/${slug}`),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(product.previewOnly ? [breadcrumbLd] : [jsonLd, breadcrumbLd]) }}
      />
      <ProductDetailView
        slug={slug}
        locale={locale}
        dict={dict}
        initialColorId={color}
        initialView={view}
      />
    </>
  );
}

