import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { INSTAGRAM_GALLERIES, INSTAGRAM_PRODUCTS, mergeInstagramCatalog } from '@/server/data/instagram-catalog';
import { CATALOG_SEED } from '@/server/data/catalog-seed';
import { StoreSnapshotSchema } from '@/lib/store-validation';
import { CURRENCIES_SEED } from '@/server/data/currencies-seed';
import { STORE_SETTINGS_SEED } from '@/server/data/catalog-seed';
import { createDemoOrderSnapshot } from '@/server/services/order-service';

describe('Instagram catalog import', () => {
  it('preserves all owner fields, original photos and variant order; import is idempotent', () => {
    const source = structuredClone(CATALOG_SEED.filter((product) => !INSTAGRAM_PRODUCTS.some((added) => added.id === product.id)));
    for (const product of source) for (const variant of product.variants) {
      variant.images = variant.images.filter((image) => !image.id.startsWith('ig-'));
    }
    source[0]!.basePricePln = 400;
    source[0]!.name.pl = 'Owner title';
    source[0]!.variants[0]!.available = false;
    const before = structuredClone(source);
    const imported = mergeInstagramCatalog(source);
    expect(source).toEqual(before);
    expect(imported).toHaveLength(source.length + 5);
    for (const original of before) {
      const saved = imported.find((product) => product.id === original.id)!;
      expect({ ...saved, variants: original.variants }).toEqual(original);
      expect(saved.variants.map((variant) => variant.id)).toEqual(original.variants.map((variant) => variant.id));
      saved.variants.forEach((variant, index) => {
        const old = original.variants[index]!;
        expect({ ...variant, images: old.images }).toEqual(old);
        expect(variant.images.slice(0, old.images.length)).toEqual(old.images);
      });
    }
    expect(mergeInstagramCatalog(imported)).toEqual(imported);
  });

  it('keeps new owner edits and does not recreate removed variants', () => {
    const source = structuredClone(CATALOG_SEED);
    const existing = source.find((product) => product.id === INSTAGRAM_PRODUCTS[0]!.id)!;
    existing.basePricePln = 450;
    existing.estimatedPrice = false;
    const original = source[0]!;
    original.variants = original.variants.filter((variant) => variant.id !== 'lilac-floral');
    const imported = mergeInstagramCatalog(source);
    expect(imported.find((product) => product.id === existing.id)).toEqual(existing);
    expect(imported[0]!.variants.some((variant) => variant.id === 'lilac-floral')).toBe(false);
    expect(() => mergeInstagramCatalog([{ ...existing, id: 'conflicting-id' }])).toThrow('collision');
  });

  it('validates five real models, ten distinct variants, local media and all four translations', () => {
    expect(StoreSnapshotSchema.safeParse({ products: CATALOG_SEED, currencies: CURRENCIES_SEED, storeSettings: STORE_SETTINGS_SEED, revision: 0 }).success).toBe(true);
    expect(INSTAGRAM_PRODUCTS).toHaveLength(5);
    expect(INSTAGRAM_PRODUCTS.flatMap((product) => product.variants)).toHaveLength(10);
    const media = [...INSTAGRAM_PRODUCTS.flatMap((product) => product.variants.flatMap((variant) => variant.images)), ...INSTAGRAM_GALLERIES.flatMap((entry) => entry.images)];
    for (const image of media) {
      expect(existsSync(join(process.cwd(), 'public', image.url))).toBe(true);
      expect(image.width).toBeGreaterThan(500);
      for (const locale of ['uk', 'pl', 'en', 'de'] as const) expect(image.alt[locale]?.length).toBeGreaterThan(10);
    }
    expect(INSTAGRAM_PRODUCTS.every((product) => product.estimatedPrice && !product.previewOnly && product.status === 'published')).toBe(true);
  });

  it('uses the imported authoritative price in a normal order calculation', () => {
    const product = INSTAGRAM_PRODUCTS[0]!;
    const result = createDemoOrderSnapshot({ orderMode: 'standard', paymentMethod: 'blik', locale: 'pl', displayCurrency: 'PLN',
      customer: { fullName: 'Test User', email: 'test@example.com', phone: '123456789', country: 'PL', city: 'Gdynia', postalCode: '81-001', address: 'Test 1' },
      items: [{ productId: product.id, variantId: product.variants[0]!.id, quantity: 2 }] }, CATALOG_SEED);
    expect(result.ok && result.order.baseTotalPln).toBe(product.basePricePln * 2);
  });
});
