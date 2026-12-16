import { notFound, permanentRedirect } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';
import { catalogHref, isCatalogCollection, COLLECTION_SECTIONS } from '@/lib/collections';
import type { CatalogSection } from '@/lib/types';

export const dynamic = 'force-dynamic';

// The catalog opens directly on EVERYDAY. Keep old shared filter URLs working.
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
  permanentRedirect(catalogHref(locale, { collection, section }));
}
