import type { Product, LocalizedText } from './types';

// Reference accessories for the client's add-on flow. Photos and credits are in
// public/images/accessories/SOURCES.md; these are not photos of TAWIOS stock.
const entries: { id: string; kind: NonNullable<Product['accessoryKind']>; name: LocalizedText; color: LocalizedText; hex: string; price: number; image: string }[] = [
  { id: 'textile-keychain', kind: 'keychain', price: 45, hex: '#39828a', image: 'textile-keychain',
    name: { pl: 'Brelok tekstylny Sowa', uk: 'Текстильний брелок «Сова»', en: 'Owl textile keychain', de: 'Textil-Schlüsselanhänger Eule' },
    color: { pl: 'Turkus i brąz', uk: 'Бірюзовий і коричневий', en: 'Turquoise and brown', de: 'Türkis und Braun' } },
  { id: 'gold-pendant', kind: 'charm', price: 50, hex: '#c0a267', image: 'gold-pendant',
    name: { pl: 'Zawieszka z karabińczykiem', uk: 'Підвіска з карабіном', en: 'Clip-on bag charm', de: 'Taschenanhänger mit Karabiner' },
    color: { pl: 'Złoty', uk: 'Золотий', en: 'Gold', de: 'Gold' } },
  { id: 'cotton-pouch', kind: 'pouch', price: 59, hex: '#e0d9c9', image: 'cotton-pouch',
    name: { pl: 'Bawełniany woreczek-organizer', uk: 'Бавовняний мішечок-органайзер', en: 'Cotton organizer pouch', de: 'Baumwoll-Organizerbeutel' },
    color: { pl: 'Naturalny', uk: 'Натуральний', en: 'Natural', de: 'Natur' } },
];
export const ACCESSORY_PRODUCTS: Product[] = entries.map(item => ({
  id: `accessory-${item.id}`, slug: `accessory-${item.id}`, category: 'wallets', accessoryKind: item.kind,
  collections: [], basePricePln: item.price, isDemoPrice: true, status: 'published', name: item.name,
  shortDescription: item.name,
  description: { pl: 'Dodatek do torebki. Zdjęcie referencyjne z Pexels; docelowy wzór i cenę potwierdza pracownia.',
    uk: 'Аксесуар до сумки. Референсне фото з Pexels; остаточну модель і ціну підтверджує майстерня.',
    en: 'Bag accessory. Pexels reference photo; final design and price are confirmed by the atelier.',
    de: 'Taschenzubehör. Pexels-Referenzfoto; endgültiges Design und Preis bestätigt das Atelier.' },
  silhouetteSpec: { bagType: 'wallet', widthRatio: 0.1, heightRatio: 0.1, defaultCarry: 'hand', availableCarries: ['hand'] },
  characteristics: [], variants: [{ id: 'standard', sku: `ADDON-${item.id.toUpperCase()}`, colorHex: item.hex,
    colorName: item.color, available: true, images: [{ id: `${item.id}-photo`, url: `/images/accessories/${item.image}.webp`,
      alt: item.name, width: 800, height: 1200, role: 'studio' }] }],
}));

/** Preserve owner edits, including drafts; add only missing bundled accessories. */
export function mergeAccessoryProducts(products: Product[]): Product[] {
  return [...products, ...ACCESSORY_PRODUCTS.filter(item => !products.some(p => p.id === item.id || p.slug === item.slug))];
}
