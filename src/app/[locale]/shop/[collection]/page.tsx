import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getDictionary } from '@/i18n';
import { isValidLocale } from '@/i18n/config';
import { CATALOG_COPY, collectionText } from '@/i18n/catalog-copy';
import { CATALOG_COLLECTIONS, COLLECTION_COVERS, isCatalogCollection } from '@/lib/collections';
import { absoluteUrl, pageMetadata, serializeJsonLd } from '@/lib/seo';
import { navigationHref } from '@/lib/catalog-navigation';
import { ShopCatalogView } from '@/components/ShopCatalogView';

export const dynamic = 'force-dynamic';
export async function generateStaticParams() { return CATALOG_COLLECTIONS.map((collection) => ({ collection })); }
export async function generateMetadata({ params }: { params: Promise<{ locale: string; collection: string }> }): Promise<Metadata> {
  const { locale, collection } = await params;
  if (!isValidLocale(locale) || !isCatalogCollection(collection)) return {};
  const copy = collectionText(locale, collection);
  return pageMetadata({ locale, path: `/shop/${collection}`, title: `${collection.toUpperCase()} — ${copy.title} — TAWIOS`,
    description: copy.description, image: { url: COLLECTION_COVERS[collection], alt: copy.title } });
}
export default async function CollectionPage({ params, searchParams }: {
  params: Promise<{ locale: string; collection: string }>; searchParams: Promise<{ section?: string }>;
}) {
  const { locale, collection } = await params;
  if (!isValidLocale(locale) || !isCatalogCollection(collection)) notFound();
  const query = await searchParams;
  if (query.section) redirect(navigationHref(locale, 'shop', query.section === 'backpacks' ? 'backpack' : undefined, collection));
  const breadcrumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'TAWIOS', item: absoluteUrl(`/${locale}`) },
    { '@type': 'ListItem', position: 2, name: CATALOG_COPY[locale].catalog, item: absoluteUrl(`/${locale}/shop`) },
    { '@type': 'ListItem', position: 3, name: collection.toUpperCase(), item: absoluteUrl(`/${locale}/shop/${collection}`) },
  ] };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumb) }} />
    <ShopCatalogView locale={locale} dict={getDictionary(locale)} collection={collection} />
  </>;
}
