import type { CatalogCollection, Locale, Product } from './types';
import type { ConfiguratorCatalog } from './configurator';

export const NAV_BAG_TYPES = ['backpack', 'crossbody', 'shopper'] as const;
export type NavBagType = typeof NAV_BAG_TYPES[number];
export type CatalogTarget = 'shop' | 'create';
export const CATALOG_NAV_EVENT = 'tawios:open-catalog-navigation';
const labels = {
  pl: { back: 'Wstecz', backpack: 'Plecaki', crossbody: 'Crossbody', shopper: 'Shopperki', everyday: 'Na co dzień', elegant: 'Wieczorowe', trendy: 'Nowości', all: 'Wszystkie modele', color: 'Kolor', clear: 'Wyczyść filtry' },
  uk: { back: 'Назад', backpack: 'Рюкзаки', crossbody: 'Кросбоді', shopper: 'Шопери', everyday: 'На щодень', elegant: 'Вечірні', trendy: 'Новинки', all: 'Усі моделі', color: 'Колір', clear: 'Скинути фільтри' },
  en: { back: 'Back', backpack: 'Backpacks', crossbody: 'Crossbody', shopper: 'Shoppers', everyday: 'Everyday', elegant: 'Evening', trendy: 'New arrivals', all: 'All models', color: 'Colour', clear: 'Clear filters' },
  de: { back: 'Zurück', backpack: 'Rucksäcke', crossbody: 'Umhängetaschen', shopper: 'Shopper', everyday: 'Für jeden Tag', elegant: 'Abendtaschen', trendy: 'Neuheiten', all: 'Alle Modelle', color: 'Farbe', clear: 'Filter zurücksetzen' },
};
export const navigationCopy = (locale: Locale) => labels[locale];
export function navigationHref(locale: Locale, target: CatalogTarget, type?: NavBagType | 'evening', collection?: CatalogCollection) {
  const query = new URLSearchParams();
  if (collection) query.set('view', collection);
  if (type) query.set('type', type);
  return `/${locale}/${target === 'shop' ? 'shop' : 'create-bag'}${query.size ? `?${query}` : ''}`;
}
export function openCatalogNavigation(target: CatalogTarget) {
  window.dispatchEvent(new CustomEvent(CATALOG_NAV_EVENT, { detail: { target } }));
}
export function catalogProductType(product: Product, catalog: ConfiguratorCatalog) {
  if (product.category === 'wallets') return 'accessories';
  const modelType = catalog.models.find(m => m.productId === product.id)?.type;
  if (modelType === 'backpack' || product.category === 'backpacks') return 'backpack';
  if (modelType === 'shopper') return 'shopper';
  return 'crossbody';
}
