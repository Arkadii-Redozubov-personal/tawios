import { ACCESSORY_PRODUCTS, mergeAccessoryProducts } from '@/lib/accessory-products';
import { describe, expect, it } from 'vitest';
import { navigationHref, catalogProductType, NAV_BAG_TYPES } from '@/lib/catalog-navigation';
import { defaultConfigurator, configureBag, initialConfiguration, complementaryProducts } from '@/lib/configurator';
import { getDemoSnapshot } from '@/server/store-repository';
import { filterCollectionProducts, getProductCollection } from '@/lib/collections';

const store = getDemoSnapshot();
const catalog = defaultConfigurator(store.products);
describe('Catalog and custom-order navigation', () => {
  it('keeps shop collection and type in links, while custom-order links retain the collection and preselect the type', () => {
    expect(navigationHref('pl', 'shop', 'backpack')).toBe('/pl/shop?type=backpack');
    expect(navigationHref('uk', 'shop', 'crossbody', 'everyday')).toBe('/uk/shop?view=everyday&type=crossbody');
    expect(navigationHref('pl', 'create', 'shopper', 'trendy')).toBe('/pl/create-bag?view=trendy&type=shopper');
    expect(NAV_BAG_TYPES).toEqual(['backpack', 'crossbody', 'shopper']);
  });
  it('filters the requested type within the collection without mixing unrelated products', () => {
    for (const collection of ['everyday', 'elegant', 'trendy'] as const) {
      for (const type of NAV_BAG_TYPES) {
        const visible = filterCollectionProducts(store.products, { collection }).filter(p => catalogProductType(p, catalog) === type);
        for (const p of visible) {
          expect(getProductCollection(p)).toBe(collection);
          if (type === 'backpack') expect(p.category).toBe('backpacks');
          else expect(p.category).not.toBe('backpacks');
        }
      }
    }
  });
  it('supports unselected hardware and validates a selected finish without a surcharge', () => {
    const model = catalog.models.find(m => m.hardwareChoices?.includes('silver'))!;
    const selection = initialConfiguration(catalog, model)!;
    expect(selection.hardware).toBeUndefined();
    const standard = configureBag(store.products, catalog, selection);
    const silver = configureBag(store.products, catalog, { ...selection, hardware: 'silver' });
    expect(silver.unitPricePln).toBe(standard.unitPricePln);
    const disabled = structuredClone(catalog);
    disabled.models.find(m => m.productId === model.productId)!.hardwareChoices = [];
    expect(() => configureBag(store.products, disabled, { ...selection, hardware: 'silver' })).toThrow('INVALID_HARDWARE');
  });
  it('offers only small accessories while excluding the selected bag and unavailable goods', () => {
    const model = catalog.models.find(m => m.type === 'backpack')!;
    const suggestions = complementaryProducts(store.products, model);
    expect(suggestions.length).toBeGreaterThanOrEqual(3);
    expect(suggestions.length).toBeLessThanOrEqual(4);
    for (const product of suggestions) {
      expect(product.id).not.toBe(model.productId);
      expect(product.accessoryKind).toBeDefined();
      expect(product.category).toBe('wallets');
      expect(product.status).toBe('published');
      expect(product.variants.some(v => v.available)).toBe(true);
    }
    expect(complementaryProducts(store.products, { ...model, accessoryProductIds: [] })).toEqual([]);
  });
  it('preserves owner accessory edits and drafts without duplicating bundled items', () => {
    const edited = { ...ACCESSORY_PRODUCTS[0]!, basePricePln: 65, status: 'draft' as const };
    const merged = mergeAccessoryProducts([edited]);
    expect(merged).toHaveLength(3);
    expect(merged[0]).toEqual(edited);
    expect(mergeAccessoryProducts(merged)).toEqual(merged);
  });

});
