import { getDictionary } from '@/i18n';
import { ShopJourney } from '@/components/ShopJourney';
import { pageMetadata } from '@/lib/seo';
import { CATALOG_COPY } from '@/i18n/catalog-copy';
import { notFound, redirect } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';
import { catalogHref, isCatalogCollection, COLLECTION_SECTIONS } from '@/lib/collections';
import type { CatalogSection } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return pageMetadata({ locale, path: '/shop', title: `${CATALOG_COPY[locale].catalog} — TAWIOS`, description: CATALOG_COPY[locale].intro });
}
// Keep shared legacy filter URLs; the menu opens a normal filtered catalog.
export default async function ShopPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ collection?: string; category?: string; section?: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const query = await searchParams;
  const collection = isCatalogCollection(query.collection) ? query.collection : 'everyday';
  const legacySection: CatalogSection | undefined = query.category === 'backpacks' ? 'backpacks' :
    query.category === 'crossbody' ? (collection === 'everyday' ? 'small-bags' : 'shoulder-bags') :
    query.category && query.category !== 'all' ? 'bags' : undefined;
  const section = COLLECTION_SECTIONS[collection].find((id) => id === query.section) ??
    (legacySection && COLLECTION_SECTIONS[collection].includes(legacySection) ? legacySection : undefined);
  if (query.collection || query.category || query.section) redirect(catalogHref(locale, { collection, section }));
  return <ShopJourney locale={locale} dict={getDictionary(locale)} />;
}
