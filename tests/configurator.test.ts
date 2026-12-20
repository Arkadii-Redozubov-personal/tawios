import { describe, expect, it } from 'vitest';
import { BagConfigurationSchema, ConfiguratorCatalogSchema, collectionModels, complementaryProducts, availableColors, cartLineKey, configureBag, defaultConfigurator, initialConfiguration, resolveCartItem, upsertConfiguredCart, initialDesignConfiguration } from '@/lib/configurator';
import { CheckoutOrderSchema } from '@/lib/validation';
import { StoreSnapshotSchema } from '@/lib/store-validation';
import { createDemoOrderSnapshot } from '@/server/services/order-service';
import { getDemoSnapshot } from '@/server/store-repository';
import { serializeStoreContent } from '@/lib/store-content';

const store = getDemoSnapshot();
const catalog = defaultConfigurator(store.products);
const model = catalog.models.find(m => m.productId === 'prod-ring-backpack')!;
const product = store.products.find(p => p.id === model.productId)!;
const selection = initialConfiguration(catalog, model)!;
const makeInput = (items: unknown[]) => CheckoutOrderSchema.parse({ orderMode: 'request', locale: 'pl', displayCurrency: 'PLN',
  customer: { fullName: 'Test Customer', email: 'test@example.com', phone: '+48123456789' }, items });
const line = { productId: product.id, variantId: product.variants[0]!.id, quantity: 1, configuration: selection };

describe('Bag configurator and persisted manufacturing specification', () => {

  it('preserves independent fabrics, colours and wishes through the server order snapshot', () => {
    const config = { ...selection, materialId: 'cotton', partMaterials: { body: 'cotton', handles: 'velvet', bottom: 'woven', strap: 'leather' }, note: 'Proszę o dodatkowy szew.' };
    const bag = configureBag(store.products, catalog, config);
    expect(bag.materials?.handles?.texture).toBe('velvet');
    expect(bag.materials?.bottom?.texture).toBe('woven');
    expect(bag.materials?.strap?.texture).toBe('leather');
    expect(bag.materialPricePln).toBe(60);
    const result = createDemoOrderSnapshot(makeInput([{ ...line, configuration: config }]), store.products, store.currencies, catalog);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.order.items[0]?.configuredBag?.selection).toEqual(config);
    expect(cartLineKey({ ...line, configuration: config })).not.toBe(cartLineKey(line));
    expect(cartLineKey({ ...line, configuration: { ...config, note: 'Inny szew' } })).not.toBe(cartLineKey({ ...line, configuration: config }));
  });
  it('validates each fabric palette and rejects unavailable mixed materials', () => {
    const config = { ...selection, partMaterials: { handles: 'velvet' } };
    const next = structuredClone(catalog);
    next.materials.find(m => m.id === 'velvet')!.colorIds = ['brown'];
    expect(() => configureBag(store.products, next, config)).toThrow('INVALID_COLOR');
    expect(() => configureBag(store.products, catalog, { ...config, partMaterials: { handles: 'missing' } })).toThrow('INVALID_PART_MATERIAL');
    expect(() => configureBag(store.products, catalog, { ...config, partMaterials: { body: 'velvet' } })).toThrow('INVALID_BODY_MATERIAL');
    expect(BagConfigurationSchema.safeParse({ ...config, note: 'a'.repeat(501) }).success).toBe(false);
    expect(configureBag(store.products, catalog, selection).materials?.body?.id).toBe(selection.materialId);
  });
  it('starts new storefront designs with distinct fabrics and colours for all available parts', () => {
    const design = initialDesignConfiguration(catalog, model)!;
    expect(design.partMaterials).toEqual({ body: 'cotton', handles: 'velvet', bottom: 'woven', strap: 'leather' });
    expect(design.colors).toEqual({ body: 'blush', handles: 'pink', bottom: 'rose', strap: 'dusty-rose' });
    expect(configureBag(store.products, catalog, design).materialPricePln).toBe(60);
    const limited = structuredClone(catalog);
    limited.materials.forEach(m => { m.enabled = m.id === 'cotton'; m.colorIds = ['navy']; });
    const fallback = initialDesignConfiguration(limited, model)!;
    expect(Object.values(fallback.colors).every(c => c === 'navy')).toBe(true);
    expect(configureBag(store.products, limited, fallback).materialPricePln).toBe(0);
  });
  it('accepts the default catalog and all published real model configurations', () => {
    expect(ConfiguratorCatalogSchema.safeParse(catalog).success).toBe(true);
    expect(StoreSnapshotSchema.safeParse({ ...store, configurator: catalog }).success).toBe(true);
    for (const m of catalog.models.filter(m => store.products.find(p => p.id === m.productId)?.status === 'published')) {
      const config = initialConfiguration(catalog, m)!;
      expect(configureBag(store.products, catalog, config).unitPricePln).toBeGreaterThan(0);
    }
  });
  it('calculates the base, material and extras on the server and preserves four independent colors and finished lengths', () => {
    const config = { ...selection, materialId: 'woven', colors: { body: 'lime', handles: 'brown', bottom: 'olive', strap: 'navy' }, pocket: true, handleLengthCm: 55, strapLengthCm: 120 };
    const result = createDemoOrderSnapshot(makeInput([{ ...line, quantity: 2, configuration: config, unitPricePln: 1, quotedUnitPricePln: product.basePricePln + 115 }]), store.products, store.currencies, catalog);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const item = result.order.items[0]!;
    expect(item.unitPricePln).toBe(product.basePricePln + 40 + 25 + 25 + 25);
    expect(item.lineTotalPln).toBe(item.unitPricePln * 2);
    expect(item.configuredBag?.selection).toEqual(config);
    expect(item.configuredBag?.colors.handles?.hex).toBe('#79533b');
    expect(item.configuredBag?.materialName.pl).toBe('Tkanina tapicerska');
    const next = structuredClone(catalog);
    next.colors.find(c => c.id === 'brown')!.name.pl = 'Changed'; next.extras.pocket = 999;
    expect(item.configuredBag?.colors.handles?.name.pl).toBe('Brązowy');
    expect(item.configuredBag?.pocketPricePln).toBe(25);
  });
  it('rejects disabled models/materials, unavailable colors, stale templates and unsupported parts', () => {
    const invalid = [
      { ...selection, version: 999 }, { ...selection, materialId: 'not-a-fabric' },
      { ...selection, colors: { ...selection.colors, body: 'not-a-color' } },
      { ...selection, handleLengthCm: 14 }, { ...selection, handleLengthCm: 81 },
      { ...selection, strapLengthCm: 161 }, { ...selection, strapLengthCm: 40.5 },
      { ...selection, modelId: 'prod-botanical-wallet' },
    ];
    for (const value of invalid) expect(() => configureBag(store.products, catalog, value)).toThrow();
    for (const which of ['model', 'material', 'color'] as const) {
      const next = structuredClone(catalog);
      if (which === 'model') next.models.find(m => m.productId === model.productId)!.enabled = false;
      if (which === 'material') next.materials.find(m => m.id === selection.materialId)!.enabled = false;
      if (which === 'color') next.colors.find(c => c.id === selection.colors.body)!.enabled = false;
      expect(() => configureBag(store.products, next, selection)).toThrow();
    }
    const next = structuredClone(catalog); next.models.find(m => m.productId === model.productId)!.parts = ['body'];
    expect(() => configureBag(store.products, next, selection)).toThrow();
    expect(() => configureBag(store.products, next, { ...selection, colors: { body: 'beige' }, handleLengthCm: 55 })).toThrow();
  });
  it('restricts the palette to colors supported by both the model and the material', () => {
    const next = structuredClone(catalog); next.materials[0]!.colorIds = ['navy'];
    expect(availableColors(next, model, next.materials[0]!.id).map(c => c.id)).toEqual(['navy']);
    expect(() => configureBag(store.products, next, selection)).toThrow();
    expect(initialConfiguration(next, model)?.colors.body).toBe('navy');
  });
  it('keeps a standard item and different custom combinations separate, while identical choices have a stable key', () => {
    const a = cartLineKey(line); const b = cartLineKey({ ...line, configuration: { ...selection, pocket: true } });
    expect(a).not.toBe(b);
    expect(a).not.toBe(cartLineKey({ ...line, configuration: undefined }));
    expect(a).toBe(cartLineKey({ ...line, configuration: { ...selection, colors: { strap: selection.colors.strap, bottom: selection.colors.bottom, handles: selection.colors.handles, body: selection.colors.body } } }));
    const mixed = createDemoOrderSnapshot(makeInput([line, { ...line, configuration: { ...selection, pocket: true } }, { ...line, configuration: undefined }]), store.products, store.currencies, catalog);
    expect(mixed.ok).toBe(true);
    if (mixed.ok) {
      expect(mixed.order.items).toHaveLength(3);
      expect(mixed.order.baseTotalPln).toBe(product.basePricePln * 3 + 25);
      expect(mixed.order.items[2]!.configuredBag).toBeUndefined();
    }
  });
  it('rejects a product/model mismatch and a stale quoted price without accepting an unintended total', () => {
    const mismatch = createDemoOrderSnapshot(makeInput([{ ...line, configuration: { ...selection, modelId: 'prod-dome-backpack' } }]), store.products, store.currencies, catalog);
    expect(mismatch).toMatchObject({ ok: false, code: 'INVALID_CONFIGURATION' });
    const changed = createDemoOrderSnapshot(makeInput([{ ...line, quotedUnitPricePln: 1 }]), store.products, store.currencies, catalog);
    expect(changed).toMatchObject({ ok: false, code: 'PRICE_CHANGED' });
  });
  it('replaces an edited configuration while preserving quantity and merging identical target lines', () => {
    const original = { ...line, slug: product.slug, quantity: 2 };
    const modified = { ...original, quantity: 1, configuration: { ...selection, pocket: true } };
    expect(upsertConfiguredCart([original], modified, selection)).toEqual([{ ...modified, quantity: 2 }]);
    const existing = { ...modified, quantity: 3 };
    expect(upsertConfiguredCart([original, existing], modified, selection)).toEqual([{ ...modified, quantity: 5 }]);
    expect(upsertConfiguredCart([original], original, selection)).toEqual([original]);
  });
  it('marks a stale cart configuration as unavailable instead of pricing it as a standard product', () => {
    expect(resolveCartItem({ ...line, slug: product.slug, configuration: { ...selection, materialId: 'removed' } }, store.products, catalog)).toMatchObject({ invalidConfiguration: true, unitPricePln: 0 });
  });
  it('includes admin configurator changes in dirty tracking and validates catalog references', () => {
    const first = { ...store, configurator: catalog };
    const second = structuredClone(first); second.configurator.extras.strap += 1;
    expect(serializeStoreContent(first)).not.toBe(serializeStoreContent(second));
    second.configurator.models[0]!.productId = 'missing';
    expect(StoreSnapshotSchema.safeParse(second).success).toBe(false);
    expect(BagConfigurationSchema.safeParse({ ...selection, colors: { ...selection.colors, unexpected: 'black' } }).success).toBe(false);
  });
});

describe('Collection journeys, hardware and accessories', () => {
  it('keeps each collection isolated and excludes unpublished/disabled models', () => {
    for (const collection of ['everyday', 'elegant', 'trendy']) {
      const matches = collectionModels(store.products, catalog.models, collection);
      expect(matches.length).toBeGreaterThan(0);
      for (const m of matches) expect(store.products.find(p => p.id === m.productId)?.collection).toBe(collection);
      expect(collectionModels(store.products, matches.map(m => ({ ...m, enabled: false })), collection)).toEqual([]);
      expect(collectionModels(store.products.map(p => ({ ...p, status: 'draft' as const })), matches, collection)).toEqual([]);
    }
  });
  it('saves the hardware finish in the order snapshot and keeps finishes as separate cart lines', () => {
    const silver = { ...selection, hardware: 'silver' as const };
    const result = createDemoOrderSnapshot(makeInput([{ ...line, configuration: silver }]), store.products, store.currencies, catalog);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.order.items[0]?.configuredBag?.selection.hardware).toBe('silver');
    expect(cartLineKey({ ...line, configuration: silver })).not.toBe(cartLineKey(line));
    const next = structuredClone(catalog);
    next.models.find(m => m.productId === model.productId)!.hardwareChoices = ['gold'];
    expect(() => configureBag(store.products, next, silver)).toThrow('INVALID_HARDWARE');
    next.models.find(m => m.productId === model.productId)!.hardwareChoices = [];
    expect(() => configureBag(store.products, next, silver)).toThrow('INVALID_HARDWARE');
    const { hardware: omitted, ...withoutHardware } = silver;
    expect(omitted).toBe('silver');
    expect(configureBag(store.products, next, withoutHardware).selection.hardware).toBeUndefined();
  });
  it('recommends only published purchasable real accessories and respects per-model choices', () => {
    const wallet = store.products.find(p => p.accessoryKind === 'keychain')!;
    const available = { ...wallet, variants: wallet.variants.map(v => ({ ...v, available: true })) };
    const products = [product, available];
    expect(complementaryProducts(products, model).map(p => p.id)).toEqual([wallet.id]);
    expect(complementaryProducts(products, { ...model, accessoryProductIds: [] })).toEqual([]);
    expect(complementaryProducts(products, { ...model, accessoryProductIds: [model.productId] })).toEqual([]);
    expect(complementaryProducts([product, { ...available, status: 'draft' }], model)).toEqual([]);
    expect(complementaryProducts([product, { ...available, variants: available.variants.map(v => ({ ...v, available: false, madeToOrder: true })) }], model)).toEqual([]);
    expect(StoreSnapshotSchema.safeParse({ ...store, configurator: { ...catalog, models: [{ ...model, accessoryProductIds: ['unknown-product'] }] } }).success).toBe(false);
  });
});

describe('Named 2D model choices from the client reference', () => {
  it('offers Classic, Comfort and Lux as distinct backpack designs', () => {
    const backpack = catalog.models.find(m => m.type === 'backpack' && m.designs?.length)!;
    expect(backpack.designs!.map(d => d.name.pl)).toEqual(['Classic', 'Comfort', 'Lux']);
    expect(backpack.designs!.map(d => d.basePricePln)).toEqual([250, 280, 310]);
    const classic = initialConfiguration(catalog, backpack, 'classic')!;
    const lux = initialConfiguration(catalog, backpack, 'lux')!;
    expect(configureBag(store.products, catalog, classic).shape).toBe('dome');
    expect(configureBag(store.products, catalog, lux).shape).toBe('ring');
    expect(classic.colors.body).toBe('sky');
    expect(cartLineKey({ ...line, configuration: classic })).not.toBe(cartLineKey({ ...line, configuration: lux }));
  });
  it('uses the chosen design price and name on the server, independently of the catalog product', () => {
    const backpack = catalog.models.find(m => m.type === 'backpack' && m.designs?.length)!;
    const p = store.products.find(p => p.id === backpack.productId)!;
    const config = { ...initialConfiguration(catalog, backpack, 'lux')!, materialId: 'woven', pocket: true };
    const result = createDemoOrderSnapshot(makeInput([{ productId: p.id, variantId: p.variants[0]!.id, quantity: 2, configuration: config, quotedUnitPricePln: 375 }]), store.products, store.currencies, catalog);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.baseTotalPln).toBe(750);
    expect(result.order.items[0]!.productName).toBe('Lux');
    expect(result.order.items[0]!.configuredBag!.selection.designId).toBe('lux');
    const edited = structuredClone(catalog);
    edited.models.find(m => m.productId === backpack.productId)!.designs!.find(d => d.id === 'lux')!.name.pl = 'Renamed';
    expect(result.order.items[0]!.configuredBag!.modelName.pl).toBe('Lux');
    edited.models.find(m => m.productId === backpack.productId)!.designs!.find(d => d.id === 'lux')!.enabled = false;
    expect(() => configureBag(store.products, edited, config)).toThrow('INVALID_DESIGN');
    expect(() => configureBag(store.products, catalog, { ...config, designId: 'unknown' })).toThrow('INVALID_DESIGN');
  });
  it('allows only the parts available on the selected design and keeps legacy configurations valid', () => {
    const evening = catalog.models.find(m => m.type === 'evening' && m.designs?.length)!;
    const maya = initialConfiguration(catalog, evening, 'maya')!;
    expect(configureBag(store.products, catalog, maya).parts).toEqual(['body', 'bottom']);
    expect(() => configureBag(store.products, catalog, { ...maya, strapLengthCm: 100 })).toThrow('INVALID_LENGTH');
    expect(configureBag(store.products, catalog, selection).basePricePln).toBe(product.basePricePln);
    const invalid = structuredClone(catalog);
    invalid.models.find(m => m.productId === evening.productId)!.designs!.push({ ...evening.designs![0]! });
    expect(ConfiguratorCatalogSchema.safeParse(invalid).success).toBe(false);
  });
});
