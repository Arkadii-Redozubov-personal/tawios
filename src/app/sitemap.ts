import type { MetadataRoute } from 'next';
import { LOCALES } from '@/i18n/config';
import { getPublishedProducts } from '@/server/services/catalog-service';
import { absoluteUrl, isSiteIndexable, localizedAlternates } from '@/lib/seo';
import { getServerStore } from '@/server/store-repository';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isSiteIndexable()) return [];
  const products = getPublishedProducts((await getServerStore()).products).filter((product) => !product.previewOnly);
  const staticPaths = [
    '',
    '/shop/everyday',
    '/shop/elegant',
    '/shop/trendy',
    '/shop/sale',
    '/create-bag',
    '/about',
    '/contact',
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of LOCALES) {
    for (const path of staticPaths) {
      entries.push({
        url: absoluteUrl(`/${locale}${path}`),
        alternates: { languages: localizedAlternates(path) },
        changeFrequency: 'weekly',
        priority: path === '' ? 1 : 0.8,
      });
    }
    for (const product of products) {
      entries.push({
        url: absoluteUrl(`/${locale}/product/${product.slug}`),
        alternates: { languages: localizedAlternates(`/product/${product.slug}`) },
        images: [...new Set(product.variants.flatMap((v) => v.images.map((i) => absoluteUrl(i.url))))],
        changeFrequency: 'weekly',
        priority: 0.9,
      });
    }
  }

  return entries;
}

