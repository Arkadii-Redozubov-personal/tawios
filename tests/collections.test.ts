import { describe, expect, it } from 'vitest';
import { catalogHref, filterCollectionProducts, getProductCollection, getProductCollections, getProductSection, isCatalogCollection, migrateProductCatalog, COLLECTION_SECTIONS } from '@/lib/collections';
import { ProductSchema } from '@/lib/store-validation';
import { CATALOG_SEED } from '@/server/data/catalog-seed';
import { getPreviewCatalog } from '@/server/data/catalog-preview';
import { createDemoOrderSnapshot } from '@/server/services/order-service';

describe('Collection-first catalog', () => {
  it('migrates legacy multi-selections to one collection without losing model data', () => {
    const { collection, catalogSection, ...legacy } = CATALOG_SEED[0]!;
    void collection; void catalogSection;
    legacy.collections = ['everyday', 'elegant'];
    const migrated = migrateProductCatalog(ProductSchema.parse(legacy));
    expect(migrated.collection).toBe('elegant');
    expect(migrated.collections).toEqual(['elegant']);
    expect(migrated.variants).toEqual(legacy.variants);
    expect(migrated.basePricePln).toBe(legacy.basePricePln);
    expect(migrateProductCatalog(migrated)).toEqual(migrated);
    expect(legacy.collections).toEqual(['everyday', 'elegant']);
  });
  it('keeps the three primary collections disjoint and hides drafts', () => {
    const grouped = ['everyday', 'elegant', 'trendy'].flatMap((collection) =>
      filterCollectionProducts(CATALOG_SEED, { collection: collection as 'everyday' | 'elegant' | 'trendy' }));
    expect(grouped).toHaveLength(13);
    expect(new Set(grouped.map((p) => p.id)).size).toBe(13);
    expect(grouped.every((p) => p.status === 'published')).toBe(true);
    expect(getProductCollections(CATALOG_SEED[0]!)).toEqual(['elegant']);
  });
  it('respects manual reassignment and validates collection-specific sections', () => {
    const original = CATALOG_SEED[0]!;
    const reassigned = ProductSchema.parse({ ...original, collection: 'trendy', collections: ['trendy'], catalogSection: 'shoulder-bags' });
    expect(filterCollectionProducts([reassigned], { collection: 'elegant' })).toEqual([]);
    expect(filterCollectionProducts([reassigned], { collection: 'trendy', section: 'shoulder-bags' })).toHaveLength(1);
    expect(ProductSchema.safeParse({ ...reassigned, catalogSection: 'small-bags' }).success).toBe(false);
    expect(ProductSchema.safeParse({ ...original, catalogSection: 'bags' }).success).toBe(false);
    expect(ProductSchema.safeParse({ ...original, collections: ['elegant', 'trendy'] }).success).toBe(false);
    expect(ProductSchema.safeParse({ ...reassigned, catalogSection: undefined }).success).toBe(false);
  });
  it('keeps explicit legacy opt-outs and does not invent an assignment for unknown models', () => {
    expect(getProductCollection({ slug: 'quilted-flap-bag', collections: [] })).toBeUndefined();
    expect(getProductCollection({ slug: 'new-model' })).toBeUndefined();
    expect(getProductCollection({ slug: 'quilted-flap-bag', collections: ['trendy'] })).toBe('trendy');
  });
  it('includes SALE products in their primary collection and uses the existing current price', () => {
    const product = { ...CATALOG_SEED[0]!, previousPricePln: 500 };
    expect(ProductSchema.safeParse(product).success).toBe(true);
    expect(filterCollectionProducts([product], { collection: 'sale' })).toHaveLength(1);
    expect(filterCollectionProducts([product], { collection: 'elegant' })).toHaveLength(1);
    expect(ProductSchema.safeParse({ ...product, previousPricePln: product.basePricePln }).success).toBe(false);
    const order = createDemoOrderSnapshot({ orderMode: 'request', locale: 'pl', displayCurrency: 'PLN',
      customer: { fullName: 'Test User', email: 'test@example.com', phone: '123456789' },
      items: [{ productId: product.id, variantId: product.variants[0]!.id, quantity: 2 }] }, [product]);
    expect(order.ok && order.order.baseTotalPln).toBe(product.basePricePln * 2);
    expect(filterCollectionProducts(CATALOG_SEED, { collection: 'sale' })).toEqual([]);
  });
  it('creates localized URLs and drops incompatible subcategories on a collection switch', () => {
    expect(catalogHref('pl', { collection: 'trendy', section: 'shoulder-bags' })).toBe('/pl/shop/trendy?section=shoulder-bags');
    expect(catalogHref('de', { collection: 'elegant', section: 'backpacks' })).toBe('/de/shop/elegant');
    expect(catalogHref('uk')).toBe('/uk/shop');
    expect(isCatalogCollection(['trendy'])).toBe(false);
    expect(isCatalogCollection('unexpected')).toBe(false);
    expect(isCatalogCollection('sale')).toBe(true);
  });
  it('fills all preview sections without adding demonstration products to the real seed', () => {
    const preview = getPreviewCatalog();
    expect(preview.every((p) => ProductSchema.safeParse(p).success)).toBe(true);
    for (const collection of ['everyday', 'trendy'] as const) for (const section of COLLECTION_SECTIONS[collection]) {
      const products = filterCollectionProducts(preview, { collection, section });
      expect(products.length).toBeGreaterThan(0);
      expect(products.every((p) => getProductSection(p) === section)).toBe(true);
    }
    expect(preview.filter((p) => p.previewOnly)).toHaveLength(3);
    expect(CATALOG_SEED.some((p) => p.previewOnly || p.previousPricePln)).toBe(false);
  });
  it('overlays owner data without overwriting edits, real discounts or the source catalog', () => {
    const source = structuredClone(CATALOG_SEED);
    const sling = source.find((p) => p.slug === 'suede-sling-bag')!;
    sling.name.pl = 'Owner edited name';
    sling.basePricePln = 320;
    sling.previousPricePln = 450;
    Object.assign(source.find((p) => p.slug === 'quilted-flap-bag')!, {
      collection: 'trendy', collections: ['trendy'], catalogSection: 'shoulder-bags', previousPricePln: 700,
    });
    const before = structuredClone(source);
    const preview = getPreviewCatalog(source);
    expect(source).toEqual(before);
    expect(preview.find((p) => p.id === sling.id)).toMatchObject({ name: sling.name, basePricePln: 320, previousPricePln: 450 });
    expect(preview.filter((p) => p.status === 'published')).toHaveLength(19);
    expect(preview.every((p) => ProductSchema.safeParse(p).success)).toBe(true);
    expect(preview.filter((p) => p.previewOnly).every((p) => p.previousPricePln === undefined)).toBe(true);
    expect(getPreviewCatalog(preview)).toEqual(preview);
  });
  it('keeps reference pages available when a template is removed and avoids duplicating a published hobo', () => {
    const source = structuredClone(CATALOG_SEED).filter((p) => p.slug !== 'quilted-flap-bag');
    source.find((p) => p.slug === 'crescent-hobo-bag')!.status = 'published';
    const preview = getPreviewCatalog(source);
    expect(preview.some((p) => p.slug === 'preview-everyday-hobo')).toBe(false);
    expect(preview.filter((p) => p.previewOnly)).toHaveLength(2);
    expect(preview.every((p) => ProductSchema.safeParse(p).success)).toBe(true);
  });
  it('rejects reference products in checkout even when directly supplied to the server', () => {
    const catalog = getPreviewCatalog();
    const product = catalog.find((p) => p.previewOnly)!;
    const result = createDemoOrderSnapshot({ orderMode: 'request', locale: 'pl', displayCurrency: 'PLN',
      customer: { fullName: 'Test User', email: 'test@example.com', phone: '123456789' },
      items: [{ productId: product.id, variantId: product.variants[0]!.id, quantity: 1 }] }, catalog);
    expect(result.ok).toBe(false);
  });
});
