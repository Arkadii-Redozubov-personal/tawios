import { z } from 'zod';
import { ConfiguratorCatalogSchema } from './configurator';
import { COLLECTION_IDS, LOCALES } from '@/lib/types';
import { isProductMediaUrl } from '@/lib/product-media';
import { COLLECTION_SECTIONS } from '@/lib/collections';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const localized = z.object({ uk: z.string().max(12000).optional(), en: z.string().max(12000).optional(),
  pl: z.string().max(12000).optional(), de: z.string().max(12000).optional() }).strict()
  .refine((value) => Object.values(value).some((text) => text?.trim()), 'At least one translation is required');
const media = z.object({ id, url: z.string().max(600).refine((value) => isProductMediaUrl(value, process.env.CLOUDINARY_CLOUD_NAME?.trim()), 'Unsupported product image URL'),
  alt: localized, angleLabel: localized.optional(), role: z.enum(['studio', 'editorial']).optional(),
  width: z.number().int().positive().max(20000), height: z.number().int().positive().max(20000) }).strict();
const carry = z.enum(['shoulder', 'crossbody', 'hand', 'back']);
export const ProductSchema = z.object({
  id, slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  category: z.enum(['flap-shoulder', 'shoulder', 'sling-belt', 'backpacks', 'crossbody', 'wallets']),
  accessoryKind: z.enum(['keychain', 'charm', 'pouch']).optional(),
  collections: z.array(z.enum(COLLECTION_IDS)).max(COLLECTION_IDS.length)
    .refine((values) => new Set(values).size === values.length, 'Collections must be unique').optional(),
  collection: z.enum(COLLECTION_IDS).optional(),
  catalogSection: z.enum(['backpacks', 'bags', 'small-bags', 'shoulder-bags']).optional(),
  previousPricePln: z.number().int().min(1).max(100000).optional(),
  previewOnly: z.literal(true).optional(),
  basePricePln: z.number().int().min(1).max(100000), estimatedPrice: z.boolean().optional(), isDemoPrice: z.boolean(),
  status: z.enum(['published', 'draft']), featuredOrder: z.number().int().min(0).optional(),
  name: localized, shortDescription: localized, description: localized,
  seoTitle: localized.optional(), seoDescription: localized.optional(),
  silhouetteSpec: z.object({ bagType: z.enum(['flap', 'sling', 'backpack', 'round', 'crescent', 'wallet']),
    widthRatio: z.number().positive().max(2), heightRatio: z.number().positive().max(2),
    defaultCarry: carry, availableCarries: z.array(carry).min(1).max(4) }).strict(),
  characteristics: z.array(z.object({ id, label: localized, value: localized, editable: z.boolean() }).strict()).max(50),
  variants: z.array(z.object({ id, sku: z.string().trim().min(1).max(100),
    colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/), colorName: localized, available: z.boolean(),
    madeToOrder: z.boolean().optional(), images: z.array(media).max(30) }).strict()).min(1).max(50),
}).strict().superRefine((product, ctx) => {
  if (product.previousPricePln !== undefined && product.previousPricePln <= product.basePricePln) {
    ctx.addIssue({ code: 'custom', path: ['previousPricePln'], message: 'Previous price must exceed the current price' });
  }
  if (product.collection) {
    if (product.collections && (product.collections.length !== 1 || product.collections[0] !== product.collection)) {
      ctx.addIssue({ code: 'custom', path: ['collections'], message: 'A product has one primary collection' });
    }
    const sections = COLLECTION_SECTIONS[product.collection];
    if ((sections.length && !product.catalogSection) || (product.catalogSection && !sections.includes(product.catalogSection))) {
      ctx.addIssue({ code: 'custom', path: ['catalogSection'], message: 'Select a valid section for this collection' });
    }
  } else if (product.catalogSection) {
    ctx.addIssue({ code: 'custom', path: ['collection'], message: 'Select a primary collection first' });
  }
});
const currency = z.object({ code: z.string().regex(/^[A-Z]{3}$/), name: localized,
  symbol: z.string().min(1).max(6), rateFromPln: z.number().positive().max(10000),
  rounding: z.enum(['whole', 'nearest5', 'exact']), symbolPosition: z.enum(['prefix', 'suffix']),
  decimals: z.number().int().min(0).max(2), isBase: z.boolean(), isSettlement: z.boolean(), active: z.boolean() }).strict();
export const StoreSnapshotSchema = z.object({
  configurator: ConfiguratorCatalogSchema.optional(),
  products: z.array(ProductSchema).min(1).max(100), currencies: z.array(currency).min(1).max(30),
  storeSettings: z.object({ instagramUrl: z.string().url().refine((value) => {
    const url = new URL(value);
    return url.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(url.hostname) && !url.username && !url.password;
  }, 'Use an HTTPS Instagram URL'), instagramHandle: z.string().min(1).max(100),
  instagramFeedMode: z.literal('curated_demo') }).strict(),
  revision: z.number().int().min(0),
}).strict().superRefine((value, ctx) => {
  if (value.configurator) {
    for (const model of value.configurator.models) {
      if (model.accessoryProductIds?.some(id => id === model.productId || !value.products.some(p => p.id === id))) ctx.addIssue({ code: 'custom', message: 'Unknown or self-referencing accessory product' });
      if (!value.products.some(p => p.id === model.productId)) ctx.addIssue({ code: 'custom', message: 'Unknown configurator product' });
    }
    for (const icons of [value.configurator.stepIcons, ...value.configurator.models.map(m => m.stepIcons)]) {
      for (const url of Object.values(icons ?? {})) if (url && !isProductMediaUrl(url, process.env.CLOUDINARY_CLOUD_NAME?.trim())) ctx.addIssue({ code: 'custom', message: 'Unsupported configurator step icon' });
    }
    for (const item of [...value.configurator.models, ...value.configurator.materials]) {
      if (item.imageUrl && !isProductMediaUrl(item.imageUrl, process.env.CLOUDINARY_CLOUD_NAME?.trim())) ctx.addIssue({ code: 'custom', message: 'Unsupported configurator image' });
    }
  }
  const unique = (values: string[], label: string) => {
    if (new Set(values).size !== values.length) ctx.addIssue({ code: 'custom', message: `${label} must be unique` });
  };
  unique(value.products.map((p) => p.id), 'Product IDs');
  unique(value.products.map((p) => p.slug), 'Product slugs');
  unique(value.products.flatMap((p) => p.variants.map((v) => v.sku)), 'SKUs');
  value.products.forEach((p) => unique(p.variants.map((v) => v.id), 'Variant IDs'));
  unique(value.currencies.map((c) => c.code), 'Currency codes');
  const pln = value.currencies.find((c) => c.code === 'PLN');
  if (!pln || !pln.active || !pln.isBase || !pln.isSettlement || pln.rateFromPln !== 1 ||
      value.currencies.some((c) => c.code !== 'PLN' && (c.isBase || c.isSettlement))) {
    ctx.addIssue({ code: 'custom', message: 'PLN must remain the only active base and settlement currency, with rate 1' });
  }
});

export const InquirySchema = z.object({
  kind: z.enum(['contact', 'consultation', 'custom_order', 'workshop']), locale: z.enum(LOCALES),
  name: z.string().trim().max(120).optional(), email: z.string().trim().email().max(180).optional(),
  contact: z.string().trim().max(180).optional(), message: z.string().trim().max(1000).optional(),
  model: z.string().trim().max(180).optional(), preferredFormat: z.enum(['video', 'pdf', 'live']).optional(),
}).strict().superRefine((value, ctx) => {
  if ((value.kind === 'contact' || value.kind === 'workshop') && !value.email) {
    ctx.addIssue({ code: 'custom', path: ['email'], message: 'Email is required' });
  }
  if (value.kind !== 'workshop' && (!value.name || value.name.length < 2)) {
    ctx.addIssue({ code: 'custom', path: ['name'], message: 'Name is required' });
  }
  if (['consultation', 'custom_order'].includes(value.kind) && (!value.contact || value.contact.length < 4)) {
    ctx.addIssue({ code: 'custom', path: ['contact'], message: 'Contact is required' });
  }
  if (value.kind === 'contact' && (!value.message || value.message.length < 5)) {
    ctx.addIssue({ code: 'custom', path: ['message'], message: 'Message is required' });
  }
});
