import type { Product } from '@/lib/types';
import { migrateProductCatalog } from '@/lib/collections';
import { CATALOG_SEED } from './catalog-seed';
import { CATALOG_REFERENCE_PHOTOS } from '@/lib/catalog-reference-photos';

// Read-only presentation overlay: never write these examples or sample discounts to Firestore.
export function getPreviewCatalog(source: readonly Product[] = CATALOG_SEED): Product[] {
  const products = source.map(migrateProductCatalog);
  const template = products.find((p) => p.slug === 'quilted-flap-bag') ?? CATALOG_SEED.find((p) => p.slug === 'quilted-flap-bag')!;
  const example = (id: string, names: Product['name']): Product => ({
    ...template, id, slug: id, name: names, previewOnly: true, isDemoPrice: true,
    collection: 'elegant', collections: ['elegant'], status: 'published', featuredOrder: undefined,
    catalogSection: undefined, previousPricePln: undefined,
    basePricePln: 250,
    seoTitle: undefined, seoDescription: undefined,
    shortDescription: { pl: 'Torebka wieczorowa na wyjątkowe okazje.', uk: 'Вечірня сумка для особливих нагод.', en: 'An evening bag for special occasions.', de: 'Eine Abendtasche für besondere Anlässe.' },
    description: { pl: 'Zdjęcie referencyjne spoza oferty TAWIOS. Model służy wyłącznie do uzgodnienia struktury katalogu.', uk: 'Референс поза асортиментом TAWIOS. Модель призначена лише для погодження структури каталогу.', en: 'Reference photo outside the TAWIOS range. Used only to review the catalog structure.', de: 'Referenzfoto außerhalb des TAWIOS-Sortiments. Nur zur Abstimmung der Katalogstruktur.' },
    characteristics: [],
    variants: [{ id: 'reference', sku: id.toUpperCase(), colorHex: '#302827',
      colorName: { pl: 'Kolor na zdjęciu', uk: 'Колір на фото', en: 'Pictured colour', de: 'Abgebildete Farbe' },
      available: false, images: [{ id: `${id}-photo`, url: `/images/preview/${CATALOG_REFERENCE_PHOTOS[id]!.file}`,
        alt: names, width: CATALOG_REFERENCE_PHOTOS[id]!.width, height: CATALOG_REFERENCE_PHOTOS[id]!.height, role: 'editorial' }] }],
  });
  const additions = [
    example('preview-clutch-silk', { pl: 'Kopertówka z ozdobnym detalem', uk: 'Клатч із декоративним оздобленням', en: 'Embellished clutch', de: 'Verzierte Clutch' }),
    example('preview-evening-bag', { pl: 'Torebka wieczorowa z zapięciem', uk: 'Вечірня сумка із застібкою', en: 'Frame evening bag', de: 'Abendtasche mit Bügelverschluss' }),
  ];
  // Use existing studio photos for a second everyday bag; no invented dimensions or materials.
  const large = products.find((p) => p.slug === 'crescent-hobo-bag') ?? CATALOG_SEED.find((p) => p.slug === 'crescent-hobo-bag')!;
  if (large.status !== 'published') additions.push({ ...large, id: 'preview-everyday-hobo', slug: 'preview-everyday-hobo',
    collection: 'everyday', collections: ['everyday'], catalogSection: 'bags', status: 'published', previewOnly: true,
    previousPricePln: undefined,
    name: { pl: 'Torebka hobo', uk: 'Сумка хобо', en: 'Hobo bag', de: 'Hobo-Tasche' },
    variants: large.variants.map((v) => ({ ...v, available: false, sku: `PREVIEW-${v.sku}` })),
  });
  const samplePrices: Record<string, number> = { 'suede-sling-bag': 350, 'boucle-sling-bag': 380 };
  return [...products.map((p) => p.previousPricePln === undefined && (samplePrices[p.slug] ?? 0) > p.basePricePln
    ? { ...p, previousPricePln: samplePrices[p.slug] } : p),
    ...additions.filter((example) => !products.some((p) => p.id === example.id || p.slug === example.slug))];
}

export function isCatalogPreviewEnabled(): boolean {
  // The public flag is intentionally compiled into Netlify's server bundle as well as the build.
  return process.env.CATALOG_PREVIEW === 'true' || process.env.NEXT_PUBLIC_CATALOG_PREVIEW === 'true';
}
