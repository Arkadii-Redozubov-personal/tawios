import { z } from 'zod';
import { getProductCollection } from './collections';
import type { Product, LocalizedText, CartItem } from './types';

export const BAG_TYPES = ['backpack', 'crossbody', 'shopper', 'evening'] as const;
export const BAG_PARTS = ['body', 'handles', 'bottom', 'strap'] as const;
export const BAG_SHAPES = ['ring', 'dome', 'flap', 'round', 'sling', 'crescent', 'shopper', 'ruffled'] as const;
export const CONFIGURATOR_STEP_KINDS = ['type', 'model', 'material', 'color', 'extras', 'summary'] as const;
export type ConfiguratorStepKind = typeof CONFIGURATOR_STEP_KINDS[number];
const stepIcons = z.object(Object.fromEntries(CONFIGURATOR_STEP_KINDS.map(key => [key, z.string().min(1).max(600).optional()])) as Record<ConfiguratorStepKind, z.ZodOptional<z.ZodString>>).strict();
export type BagPart = typeof BAG_PARTS[number];
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const text = z.object({ pl: z.string().trim().min(1).max(150), uk: z.string().max(150).optional(), en: z.string().max(150).optional(), de: z.string().max(150).optional() }).strict();
const price = z.number().int().min(0).max(100000);
const unique = <T,>(values: T[]) => new Set(values).size === values.length;
export const BagConfigurationSchema = z.object({
  version: z.number().int().positive(), modelId: id, designId: id.optional(), materialId: id,
  colors: z.object({ body: id, handles: id.optional(), bottom: id.optional(), strap: id.optional() }).strict(),
  pocket: z.boolean(), handleLengthCm: z.number().int().min(5).max(250).optional(),
  strapLengthCm: z.number().int().min(5).max(250).optional(),
  hardware: z.enum(['gold', 'silver']).optional(),
  partMaterials: z.object({ body: id.optional(), handles: id.optional(), bottom: id.optional(), strap: id.optional() }).strict().optional(),
  note: z.string().trim().max(500).optional(),
}).strict();
export const ConfiguratorCatalogSchema = z.object({
  version: z.number().int().positive(),
  stepIcons: stepIcons.optional(),
  models: z.array(z.object({
    productId: id, enabled: z.boolean(), type: z.enum(BAG_TYPES), shape: z.enum(BAG_SHAPES),
    designs: z.array(z.object({ id, name: text, shape: z.enum(BAG_SHAPES), basePricePln: price.min(1), enabled: z.boolean(), parts: z.array(z.enum(BAG_PARTS)).min(1).max(4).refine(unique).refine(v => v.includes('body')).optional() }).strict()).max(20).refine(v => unique(v.map(d => d.id))).optional(),
    stepIcons: stepIcons.optional(),
    basePricePln: price.min(1).optional(), imageUrl: z.string().max(600).optional(),
    parts: z.array(z.enum(BAG_PARTS)).min(1).max(4).refine(unique).refine(v => v.includes('body')),
    materialIds: z.array(id).min(1).max(30).refine(unique), colorIds: z.array(id).min(1).max(50).refine(unique),
    hardwareChoices: z.array(z.enum(['gold', 'silver'])).max(2).refine(unique).optional(),
    accessoryProductIds: z.array(id).max(20).refine(unique).optional(),
    pocket: z.boolean(), handleRange: z.tuple([z.number().int().min(5).max(250), z.number().int().min(5).max(250)]),
    strapRange: z.tuple([z.number().int().min(5).max(250), z.number().int().min(5).max(250)]),
  }).strict()).max(100),
  materials: z.array(z.object({ id, name: text, surchargePln: price, enabled: z.boolean(),
    texture: z.enum(['cotton', 'velvet', 'woven', 'leather']), imageUrl: z.string().max(600).optional(),
    colorIds: z.array(id).min(1).max(50).refine(unique),
  }).strict()).min(1).max(30),
  colors: z.array(z.object({ id, name: text, hex: z.string().regex(/^#[a-fA-F0-9]{6}$/), enabled: z.boolean() }).strict()).min(1).max(50),
  extras: z.object({ pocket: price, handles: price, strap: price }).strict(),
}).strict().superRefine((v, ctx) => {
  for (const [name, ids] of [['models', v.models.map(x => x.productId)], ['materials', v.materials.map(x => x.id)], ['colors', v.colors.map(x => x.id)]] as const) {
    if (!unique(ids)) ctx.addIssue({ code: 'custom', message: `Duplicate ${name}` });
  }
  for (const m of v.models) {
    if (m.handleRange[0] > m.handleRange[1] || m.strapRange[0] > m.strapRange[1] ||
      m.materialIds.some(id => !v.materials.some(x => x.id === id)) || m.colorIds.some(id => !v.colors.some(x => x.id === id))) {
      ctx.addIssue({ code: 'custom', message: `Invalid model settings: ${m.productId}` });
    }
  }
  if (v.materials.some(m => m.colorIds.some(id => !v.colors.some(c => c.id === id)))) ctx.addIssue({ code: 'custom', message: 'Unknown material color' });
});
export type BagConfiguration = z.infer<typeof BagConfigurationSchema>;
export type ConfiguratorCatalog = z.infer<typeof ConfiguratorCatalogSchema>;
export type ConfiguratorModel = ConfiguratorCatalog['models'][number];
export type ConfiguredBag = {
  selection: BagConfiguration; modelName: LocalizedText; shape: ConfiguratorModel['shape'];
  parts: BagPart[]; materialName: LocalizedText; texture: ConfiguratorCatalog['materials'][number]['texture'];
  colors: Partial<Record<BagPart, ConfiguratorCatalog['colors'][number]>>;
  materials?: Partial<Record<BagPart, ConfiguratorCatalog['materials'][number]>>;
  basePricePln: number; materialPricePln: number; pocketPricePln: number; handlesPricePln: number; strapPricePln: number; unitPricePln: number;
};
const names = (pl: string, uk: string, en: string, de: string) => ({ pl, uk, en, de });
export function defaultConfigurator(products: Product[]): ConfiguratorCatalog {
  const colors: ConfiguratorCatalog['colors'] = [
    ['beige', '#c8b69c', names('Beżowy', 'Бежевий', 'Beige', 'Beige')],
    ['black', '#29282a', names('Czarny', 'Чорний', 'Black', 'Schwarz')],
    ['burgundy', '#692c40', names('Bordowy', 'Бордовий', 'Burgundy', 'Bordeaux')],
    ['lime', '#b4b84b', names('Limonkowy', 'Лаймовий', 'Lime', 'Limette')],
    ['olive', '#6a7050', names('Oliwkowy', 'Оливковий', 'Olive', 'Oliv')],
    ['brown', '#79533b', names('Brązowy', 'Коричневий', 'Brown', 'Braun')],
    ['pink', '#d7b4b2', names('Pudrowy róż', 'Пудровий рожевий', 'Powder pink', 'Puderrosa')],
    ['blush', '#efd4d9', names('Jasny róż', 'Світло-рожевий', 'Light pink', 'Hellrosa')],
    ['rose', '#b64e73', names('Ciemny róż', 'Темно-рожевий', 'Dark pink', 'Dunkelrosa')],
    ['dusty-rose', '#bf929f', names('Przygaszony róż', 'Приглушений рожевий', 'Dusty rose', 'Altrosa')],
    ['sky', '#8ab9d1', names('Błękitny', 'Блакитний', 'Sky blue', 'Hellblau')],
    ['navy', '#334658', names('Granatowy', 'Темно-синій', 'Navy', 'Marineblau')],
  ].map(([id, hex, name]) => ({ id, hex, name, enabled: true })) as ConfiguratorCatalog['colors'];
  const colorIds = colors.map(c => c.id);
  const materials: ConfiguratorCatalog['materials'] = [
    { id: 'cotton', name: names('Bawełna', 'Бавовна', 'Cotton', 'Baumwolle'), texture: 'cotton', surchargePln: 0, enabled: true, colorIds },
    { id: 'velvet', name: names('Welur', 'Велюр', 'Velvet', 'Velours'), texture: 'velvet', surchargePln: 30, enabled: true, colorIds },
    { id: 'woven', name: names('Tkanina tapicerska', 'Оббивна тканина', 'Upholstery fabric', 'Polsterstoff'), texture: 'woven', surchargePln: 40, enabled: true, colorIds },
    { id: 'leather', name: names('Ekoskóra', 'Екошкіра', 'Faux leather', 'Kunstleder'), texture: 'leather', surchargePln: 60, enabled: true, colorIds },
  ];
  const assigned = new Set<string>();
  return { version: 1, colors, materials, extras: { pocket: 25, handles: 25, strap: 25 },
    models: products.filter(p => !p.previewOnly && p.category !== 'wallets').map(p => {
      const shape = p.id.includes('ring') ? 'ring' : p.category === 'backpacks' ? 'dome' :
        p.id.includes('gathered') ? 'shopper' : p.id.includes('ruffled') ? 'ruffled' : p.silhouetteSpec.bagType === 'wallet' ? 'flap' : p.silhouetteSpec.bagType;
      const type = p.category === 'backpacks' ? 'backpack' : shape === 'shopper' || shape === 'crescent' ? 'shopper' :
        p.collection === 'elegant' || p.id.includes('quilted') || shape === 'ruffled' ? 'evening' : 'crossbody';
      const group = `${getProductCollection(p)}:${type}`;
      const designs = assigned.has(group) ? undefined : referenceDesigns(type, p.basePricePln);
      assigned.add(group);
      return { ...(designs ? { designs } : {}), productId: p.id, enabled: true, type, shape, materialIds: materials.map(m => m.id), colorIds,
        parts: shape === 'round' || shape === 'sling' || shape === 'flap' || shape === 'ruffled' ? ['body', 'bottom', 'strap'] : ['body', 'handles', 'bottom', 'strap'],
        hardwareChoices: ['gold', 'silver'], pocket: true, handleRange: [15, 80], strapRange: [40, 160] } as ConfiguratorModel;
    }) };
}
export function availableColors(catalog: ConfiguratorCatalog, model: ConfiguratorModel, materialId: string) {
  const material = catalog.materials.find(m => m.id === materialId);
  return catalog.colors.filter(c => c.enabled && model.colorIds.includes(c.id) && material?.colorIds.includes(c.id));
}
export function initialConfiguration(catalog: ConfiguratorCatalog, model: ConfiguratorModel, designId?: string): BagConfiguration | null {
  if (designId && !model.designs?.some(d => d.id === designId && d.enabled)) return null;
  const material = catalog.materials.find(m => m.enabled && model.materialIds.includes(m.id) && availableColors(catalog, model, m.id).length);
  const choices = material ? availableColors(catalog, model, material.id) : [];
  const color = choices.find(c => c.id === 'sky') ?? choices[0];
  const parts = model.designs?.find(d => d.id === designId)?.parts ?? model.parts;
  if (!material || !color) return null;
  return { version: catalog.version, modelId: model.productId, ...(designId ? { designId } : {}), materialId: material.id,
    colors: Object.fromEntries(parts.map(part => [part, color.id])) as BagConfiguration['colors'], pocket: false };
}

/** A new storefront design demonstrates the independently configurable parts. */
export function initialDesignConfiguration(catalog: ConfiguratorCatalog, model: ConfiguratorModel, designId?: string): BagConfiguration | null {
  const selection = initialConfiguration(catalog, model, designId);
  if (!selection) return null;
  const parts = model.designs?.find(d => d.id === designId)?.parts ?? model.parts;
  const presets = { body: ['cotton', 'blush'], handles: ['velvet', 'pink'], bottom: ['woven', 'rose'], strap: ['leather', 'dusty-rose'] } as const;
  const materials = catalog.materials.filter(m => m.enabled && model.materialIds.includes(m.id) && availableColors(catalog, model, m.id).length);
  const usedMaterials = new Set<string>();
  const usedColors = new Set<string>();
  selection.partMaterials = {};
  for (const part of BAG_PARTS.filter(p => parts.includes(p))) {
    const [fabricId, colorId] = presets[part];
    const fabric = materials.find(m => m.id === fabricId && !usedMaterials.has(m.id)) ?? materials.find(m => !usedMaterials.has(m.id)) ?? materials[0]!;
    const palette = availableColors(catalog, model, fabric.id);
    const color = palette.find(c => c.id === colorId && !usedColors.has(c.id)) ?? palette.find(c => !usedColors.has(c.id)) ?? palette[0]!;
    selection.partMaterials[part] = fabric.id;
    selection.colors[part] = color.id;
    usedMaterials.add(fabric.id);
    usedColors.add(color.id);
  }
  selection.materialId = selection.partMaterials.body!;
  return selection;
}
export function configureBag(products: Product[], catalog: ConfiguratorCatalog, raw: BagConfiguration): ConfiguredBag {
  const s = BagConfigurationSchema.parse(raw);
  const product = products.find(p => p.id === s.modelId && p.status === 'published' && !p.previewOnly);
  const sourceModel = catalog.models.find(m => m.productId === s.modelId && m.enabled);
  const design = s.designId && sourceModel?.designs?.find(d => d.id === s.designId && d.enabled);
  if (s.designId && !design) throw new Error('INVALID_DESIGN');
  const model = sourceModel && { ...sourceModel, ...(design ? { shape: design.shape, basePricePln: design.basePricePln, parts: design.parts ?? sourceModel.parts } : {}) };
  const material = catalog.materials.find(m => m.id === s.materialId && m.enabled);
  if (!product || !model || !material || s.version !== catalog.version || !model.materialIds.includes(material.id)) throw new Error('CONFIGURATION_UNAVAILABLE');
  const materials: NonNullable<ConfiguredBag['materials']> = {};
  if (s.partMaterials?.body && s.partMaterials.body !== s.materialId) throw new Error('INVALID_BODY_MATERIAL');
  for (const part of BAG_PARTS) {
    const materialId = s.partMaterials?.[part] ?? s.materialId;
    if (!model.parts.includes(part)) { if (s.partMaterials?.[part]) throw new Error('INVALID_PART'); continue; }
    const fabric = catalog.materials.find(m => m.id === materialId && m.enabled && model.materialIds.includes(m.id));
    if (!fabric) throw new Error('INVALID_PART_MATERIAL');
    materials[part] = { ...fabric, name: { ...fabric.name }, colorIds: [...fabric.colorIds] };
  }
  const colors: ConfiguredBag['colors'] = {};
  for (const part of BAG_PARTS) {
    const selected = s.colors[part];
    if (!model.parts.includes(part)) { if (selected) throw new Error('INVALID_PART'); continue; }
    const color = availableColors(catalog, model, materials[part]!.id).find(c => c.id === selected);
    if (!color) throw new Error('INVALID_COLOR');
    colors[part] = { ...color };
  }
  if (s.hardware && !model.hardwareChoices?.includes(s.hardware)) throw new Error('INVALID_HARDWARE');
  if (s.pocket && !model.pocket) throw new Error('INVALID_POCKET');
  for (const [part, length, range] of [['handles', s.handleLengthCm, model.handleRange], ['strap', s.strapLengthCm, model.strapRange]] as const) {
    if (length !== undefined && (!model.parts.includes(part) || length < range[0] || length > range[1])) throw new Error('INVALID_LENGTH');
  }
  const prices = { basePricePln: model.basePricePln ?? product.basePricePln, materialPricePln: Math.max(...Object.values(materials).map(m => m!.surchargePln)),
    pocketPricePln: s.pocket ? catalog.extras.pocket : 0, handlesPricePln: s.handleLengthCm !== undefined ? catalog.extras.handles : 0,
    strapPricePln: s.strapLengthCm !== undefined ? catalog.extras.strap : 0 };
  return { selection: s, modelName: { ...(design ? design.name : product.name) }, shape: model.shape, parts: [...model.parts], materialName: new Set(Object.values(materials).map(m => m!.id)).size > 1 ? names('Materiały mieszane', 'Різні матеріали', 'Mixed materials', 'Materialmix') : { ...material.name }, texture: material.texture, colors, materials,
    ...prices, unitPricePln: Object.values(prices).reduce((sum, p) => sum + p, 0) };
}
export function configurationKey(c?: BagConfiguration) {
  return c ? JSON.stringify([c.version, c.modelId, c.materialId, ...BAG_PARTS.map(p => c.colors[p] ?? ''), c.pocket, c.handleLengthCm ?? '', c.strapLengthCm ?? '', c.hardware ?? '', c.designId ?? '', ...BAG_PARTS.map(p => c.partMaterials?.[p] ?? c.materialId), c.note ?? '']) : '';
}
export function cartLineKey(item: Pick<CartItem, 'productId' | 'variantId' | 'configuration'>) {
  return `${item.productId}:${item.variantId}:${configurationKey(item.configuration)}`;
}
export function resolveCartItem(item: CartItem, products: Product[], catalog: ConfiguratorCatalog) {
  const product = products.find(p => p.id === item.productId);
  const variant = product?.variants.find(v => v.id === item.variantId) ?? (item.configuration ? product?.variants[0] : undefined);
  if (!product || !variant) return null;
  let configured: ConfiguredBag | undefined;
  let invalidConfiguration = false;
  if (item.configuration) {
    try { configured = configureBag(products, catalog, item.configuration); } catch { invalidConfiguration = true; }
  }
  return { ...item, product, variant, configured, invalidConfiguration,
    unitPricePln: configured?.unitPricePln ?? (item.configuration ? 0 : product.basePricePln) };
}

export function upsertConfiguredCart(cart: CartItem[], next: CartItem, replace?: BagConfiguration): CartItem[] {
  const original = replace && cart.find(item => configurationKey(item.configuration) === configurationKey(replace));
  const remaining = original ? cart.filter(item => item !== original) : cart;
  const key = cartLineKey(next);
  const matching = remaining.find(item => cartLineKey(item) === key);
  const quantity = Math.min(10, (original?.quantity ?? next.quantity) + (matching?.quantity ?? 0));
  return matching ? remaining.map(item => item === matching ? { ...item, quantity } : item) : [...remaining, { ...next, quantity }];
}

// A product belongs to one collection; neither journey can leak models from another.
export function collectionModels(products: Product[], models: ConfiguratorModel[], collection: string) {
  return models.filter(m => m.enabled && products.some(p => p.id === m.productId && p.status === 'published' && !p.previewOnly && getProductCollection(p) === collection));
}
export function complementaryProducts(products: Product[], model?: ConfiguratorModel) {
  const accessory = (p: Product) => p.category === 'wallets';
  return products.filter(p => accessory(p) && p.status === 'published' && !p.previewOnly && p.id !== model?.productId && p.variants.some(v => v.available) &&
    (model?.accessoryProductIds ? model.accessoryProductIds.includes(p.id) : !!p.accessoryKind))
    .slice(0, 4);
}

// Model names and prices transcribed from the client's configurator reference.
export function referenceDesigns(type: ConfiguratorModel['type'], shopperPrice: number): NonNullable<ConfiguratorModel['designs']> {
  const rows: [string, ConfiguratorModel['shape'], number][] = type === 'backpack' ? [['Classic', 'dome', 250], ['Comfort', 'dome', 280], ['Lux', 'ring', 310]] :
    type === 'crossbody' ? [['Sofia', 'flap', 190], ['Luna', 'crescent', 220], ['Bella', 'flap', 250]] :
    type === 'evening' ? [['Maya', 'flap', 180], ['Tavios', 'crescent', 210], ['Olenka', 'flap', 240]] : [['Grace', 'shopper', shopperPrice]];
  return rows.map(([name, shape, basePricePln]) => ({ id: name.toLowerCase(), name: { pl: name, uk: name, en: name, de: name }, shape, basePricePln, enabled: true, parts: type === 'evening' ? (name === 'Olenka' ? ['body', 'handles', 'bottom'] : ['body', 'bottom']) : type === 'crossbody' ? ['body', 'bottom', 'strap'] : [...BAG_PARTS] }));
}
