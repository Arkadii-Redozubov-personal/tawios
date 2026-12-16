import { COLLECTION_IDS, type CatalogCollection, type CatalogSection, type Locale, type LocalizedText, type Product, type ProductCategory, type ProductCollection } from './types';

export const CATALOG_COLLECTIONS: CatalogCollection[] = ['everyday', 'elegant', 'trendy', 'sale'];
export const COLLECTION_SECTIONS: Record<CatalogCollection, readonly CatalogSection[]> = {
  everyday: ['backpacks', 'bags', 'small-bags'],
  trendy: ['backpacks', 'bags', 'shoulder-bags'],
  elegant: [], sale: [],
};

// Editorial migration for the existing catalog; IDs, photos and prices are preserved.
const INITIAL_ASSIGNMENTS = new Map<string, [ProductCollection, CatalogSection?]>([
  ['quilted-flap-bag', ['elegant']],
  ['suede-sling-bag', ['everyday', 'bags']],
  ['ring-flap-backpack', ['trendy', 'backpacks']],
  ['round-crossbody-bag', ['everyday', 'small-bags']],
  ['boucle-sling-bag', ['trendy', 'bags']],
  ['dome-backpack', ['everyday', 'backpacks']],
  ['crescent-hobo-bag', ['elegant']],
  ['structured-belt-bag', ['everyday', 'bags']],
  ['colorblock-saddle-bag', ['trendy', 'shoulder-bags']],
  ['botanical-zip-wallet', ['everyday', 'small-bags']],
]);

export function isProductCollection(value: unknown): value is ProductCollection {
  return typeof value === 'string' && (COLLECTION_IDS as readonly string[]).includes(value);
}
export function isCatalogCollection(value: unknown): value is CatalogCollection {
  return value === 'sale' || isProductCollection(value);
}
export function getProductCollection(product: Pick<Product, 'slug' | 'collection' | 'collections'>): ProductCollection | undefined {
  if (product.collection) return product.collection;
  if (product.collections?.length === 1) return product.collections[0];
  if (product.collections?.length === 0) return undefined;
  return INITIAL_ASSIGNMENTS.get(product.slug)?.[0] ?? product.collections?.[0];
}
// Compatibility for existing API clients; never returns multiple collections.
export function getProductCollections(product: Pick<Product, 'slug' | 'collection' | 'collections'>): ProductCollection[] {
  const collection = getProductCollection(product);
  return collection ? [collection] : [];
}
export function getProductSection(product: Product): CatalogSection | undefined {
  const collection = getProductCollection(product);
  if (!collection || !COLLECTION_SECTIONS[collection].length) return undefined;
  if (product.catalogSection && COLLECTION_SECTIONS[collection].includes(product.catalogSection)) return product.catalogSection;
  const preset = INITIAL_ASSIGNMENTS.get(product.slug)?.[1];
  if (preset && COLLECTION_SECTIONS[collection].includes(preset)) return preset;
  return product.category === 'backpacks' ? 'backpacks' : 'bags';
}
export function isOnSale(product: Pick<Product, 'basePricePln' | 'previousPricePln'>): boolean {
  return typeof product.previousPricePln === 'number' && product.previousPricePln > product.basePricePln;
}
export function migrateProductCatalog(product: Product): Product {
  const collection = getProductCollection(product);
  const catalogSection = getProductSection(product);
  const result = { ...product, collections: collection ? [collection] : [] };
  delete result.collection;
  delete result.catalogSection;
  return { ...result, ...(collection ? { collection } : {}), ...(catalogSection ? { catalogSection } : {}) };
}
export interface CatalogFilters {
  category?: ProductCategory | 'all';
  collection?: CatalogCollection | 'all';
  section?: CatalogSection | 'all';
}
export function filterCollectionProducts(products: Product[], filters: CatalogFilters = {}): Product[] {
  return products.filter((product) => product.status === 'published' &&
    (!filters.category || filters.category === 'all' || product.category === filters.category) &&
    (!filters.section || filters.section === 'all' || getProductSection(product) === filters.section) &&
    (!filters.collection || filters.collection === 'all' ||
      (filters.collection === 'sale' ? isOnSale(product) : getProductCollection(product) === filters.collection)));
}
export function catalogHref(locale: Locale, filters: CatalogFilters = {}): string {
  const collection = filters.collection && filters.collection !== 'all' ? filters.collection : undefined;
  const query = new URLSearchParams();
  if (collection && filters.section && filters.section !== 'all' && COLLECTION_SECTIONS[collection].includes(filters.section)) query.set('section', filters.section);
  return `/${locale}/shop${collection ? `/${collection}` : ''}${query.size ? `?${query}` : ''}`;
}
export const COLLECTION_COVERS: Record<CatalogCollection, string> = {
  everyday: '/images/products/round-bag-slate-studio.webp',
  elegant: '/images/products/quilted-flap-black-studio.webp',
  trendy: '/images/products/ring-backpack-navy-studio.webp',
  sale: '/images/products/suede-sling-terracotta-studio.webp',
};

export const COLLECTION_ORDER_PHOTOS: Record<CatalogCollection, { src: string; alt: LocalizedText }> = {
  everyday: { src: '/images/products/dome-backpack-sand-shoulder.webp', alt: {
    uk: 'Пісочний рюкзак TAWIOS на плечі під час прогулянки', pl: 'Piaskowy plecak TAWIOS na ramieniu podczas spaceru',
    en: 'TAWIOS sand backpack worn over the shoulder outdoors', de: 'Sandfarbener TAWIOS-Rucksack über der Schulter beim Spaziergang',
  } },
  elegant: { src: '/images/products/quilted-flap-floral-model.webp', alt: {
    uk: 'Квіткова сумка TAWIOS із клапаном у руках моделі', pl: 'Kwiatowa torebka TAWIOS z klapką w dłoniach modelki',
    en: 'Model holding a TAWIOS floral flap bag', de: 'Model mit einer floralen TAWIOS-Überschlagtasche in den Händen',
  } },
  trendy: { src: '/images/products/ring-backpack-espresso-back.webp', alt: {
    uk: 'Коричневий рюкзак TAWIOS із металевим кільцем на спині', pl: 'Brązowy plecak TAWIOS z metalowym kółkiem noszony na plecach',
    en: 'TAWIOS brown ring backpack worn on the back', de: 'Brauner TAWIOS-Rucksack mit Metallring auf dem Rücken',
  } },
  sale: { src: '/images/products/suede-sling-terracotta-worn.webp', alt: {
    uk: 'Теракотова сумка-слінг TAWIOS через плече', pl: 'Terakotowa torebka sling TAWIOS noszona przez ramię',
    en: 'TAWIOS terracotta sling bag worn crossbody', de: 'Terrakottafarbene TAWIOS-Slingtasche quer über der Schulter',
  } },
};
