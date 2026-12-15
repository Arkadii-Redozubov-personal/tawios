import { describe, expect, it } from 'vitest';
import { catalogHref, filterCollectionProducts, getProductCollections, isProductCollection } from '@/lib/collections';
import { ProductSchema } from '@/lib/store-validation';
import { CATALOG_SEED } from '@/server/data/catalog-seed';

describe('Style collections and existing catalog compatibility', () => {
  it('classifies existing Firestore records without requiring a database write', () => {
    for (const product of CATALOG_SEED) {
      const { collections, ...legacy } = product;
      expect(ProductSchema.safeParse(legacy).success).toBe(true);
      expect(getProductCollections(legacy)).toEqual(collections);
      expect(collections?.length).toBeGreaterThan(0);
    }
    expect(getProductCollections({ slug: 'new-model' })).toEqual([]);
  });

  it('respects manual reassignment and an intentionally empty collection selection', () => {
    const original = CATALOG_SEED[0]!;
    const reassigned = ProductSchema.parse({ ...original, collections: ['trendy'] });
    expect(filterCollectionProducts([reassigned], { collection: 'elegant' })).toEqual([]);
    expect(filterCollectionProducts([reassigned], { collection: 'trendy' })).toHaveLength(1);
    const removed = ProductSchema.parse({ ...original, collections: [] });
    expect(getProductCollections(removed)).toEqual([]);
    expect(filterCollectionProducts([removed], { collection: 'everyday' })).toEqual([]);
    expect(filterCollectionProducts([removed])).toHaveLength(1);
    expect(ProductSchema.safeParse({ ...original, collections: ['trendy', 'trendy'] }).success).toBe(false);
    expect(ProductSchema.safeParse({ ...original, collections: ['invented'] }).success).toBe(false);
  });

  it('combines style and silhouette filters while keeping unpublished models hidden', () => {
    const everyday = filterCollectionProducts(CATALOG_SEED, { collection: 'everyday' });
    expect(everyday.some((p) => p.slug === 'suede-sling-bag')).toBe(true);
    expect(everyday.some((p) => p.status === 'draft')).toBe(false);
    const elegantBackpacks = filterCollectionProducts(CATALOG_SEED, { collection: 'elegant', category: 'backpacks' });
    expect(elegantBackpacks).toEqual([]);
    const trendyCrossbody = filterCollectionProducts(CATALOG_SEED, { collection: 'trendy', category: 'crossbody' });
    expect(trendyCrossbody.map((p) => p.slug).sort()).toEqual(['colorblock-saddle-bag', 'round-crossbody-bag']);
    expect(filterCollectionProducts(CATALOG_SEED, { collection: 'all', category: 'all' })).toHaveLength(8);
  });

  it('keeps both filters in shareable localized URLs and removes cleared filters', () => {
    expect(catalogHref('pl', { collection: 'trendy', category: 'crossbody' }))
      .toBe('/pl/shop?collection=trendy&category=crossbody');
    expect(catalogHref('de', { collection: 'elegant', category: 'all' })).toBe('/de/shop?collection=elegant');
    expect(catalogHref('uk', { collection: 'all', category: 'all' })).toBe('/uk/shop');
    expect(isProductCollection(['trendy'])).toBe(false);
    expect(isProductCollection('unexpected')).toBe(false);
  });
});
