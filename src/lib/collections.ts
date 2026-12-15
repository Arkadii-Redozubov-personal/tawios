import { COLLECTION_IDS, type Locale, type Product, type ProductCategory, type ProductCollection } from './types';

// Initial editorial assignment, shared by seed data and older Firestore records.
// Explicit admin selections always win, including an empty selection.
const INITIAL_COLLECTIONS = new Map<string, readonly ProductCollection[]>([
  ['quilted-flap-bag', ['everyday', 'elegant']],
  ['suede-sling-bag', ['everyday']],
  ['ring-flap-backpack', ['everyday', 'trendy']],
  ['round-crossbody-bag', ['elegant', 'trendy']],
  ['boucle-sling-bag', ['everyday', 'trendy']],
  ['dome-backpack', ['everyday']],
  ['crescent-hobo-bag', ['elegant', 'trendy']],
  ['structured-belt-bag', ['everyday', 'elegant']],
  ['colorblock-saddle-bag', ['everyday', 'trendy']],
  ['botanical-zip-wallet', ['everyday']],
]);

export function isProductCollection(value: unknown): value is ProductCollection {
  return typeof value === 'string' && (COLLECTION_IDS as readonly string[]).includes(value);
}

export function getProductCollections(product: Pick<Product, 'slug' | 'collections'>): ProductCollection[] {
  return [...(product.collections ?? INITIAL_COLLECTIONS.get(product.slug) ?? [])];
}

export interface CatalogFilters {
  category?: ProductCategory | 'all';
  collection?: ProductCollection | 'all';
}

export function filterCollectionProducts(products: Product[], filters: CatalogFilters = {}): Product[] {
  return products.filter((product) => product.status === 'published' &&
    (!filters.category || filters.category === 'all' || product.category === filters.category) &&
    (!filters.collection || filters.collection === 'all' || getProductCollections(product).includes(filters.collection)));
}

export function catalogHref(locale: Locale, filters: CatalogFilters = {}): string {
  const query = new URLSearchParams();
  if (filters.collection && filters.collection !== 'all') query.set('collection', filters.collection);
  if (filters.category && filters.category !== 'all') query.set('category', filters.category);
  return `/${locale}/shop${query.size ? `?${query}` : ''}`;
}

export const COLLECTION_COVERS: Record<ProductCollection, string> = {
  everyday: '/images/products/suede-sling-silver-studio.webp',
  elegant: '/images/products/quilted-flap-black-studio.webp',
  trendy: '/images/products/round-bag-crimson-studio.webp',
};
