import type { CatalogCollection, CatalogSection, Locale } from '@/lib/types';
import { COLLECTIONS_COPY } from './collections-copy';

interface CatalogCopy {
  catalog: string; title: string; intro: string; order: string;
  allModels: string; back: string; sectionsLabel: string; switchLabel: string; empty: string;
  collectionLabel: string; sectionLabel: string; unassigned: string; adminHint: string;
  previousPrice: string; saleHint: string; saleTitle: string; saleDescription: string;
  previewProduct: string; source: string;
  sections: Record<CatalogSection, string>;
}
export const CATALOG_COPY: Record<Locale, CatalogCopy> = {
  pl: {
    catalog: 'Kolekcje', title: 'Wybierz swoją kolekcję',
    intro: 'Na co dzień, na wyjątkowy wieczór lub zgodnie z najnowszymi trendami. Zacznij od kolekcji dla siebie.',
    order: 'Złóż zamówienie',
    allModels: 'Wszystkie modele', back: 'Do kolekcji', sectionsLabel: 'Rodzaj torebki', switchLabel: 'Zmień kolekcję',
    empty: 'W tej części kolekcji nie ma jeszcze modeli. Wybierz inny rodzaj lub kolekcję.',
    collectionLabel: 'Kolekcja główna', sectionLabel: 'Podkategoria', unassigned: 'Wybierz kolekcję',
    adminHint: 'Każdy model należy do jednej kolekcji. SALE obejmuje dodatkowo modele z podaną wyższą ceną poprzednią.',
    previousPrice: 'Poprzednia cena (PLN)', saleHint: 'Pozostaw puste, jeśli produkt nie jest w promocji. Poprzednia cena musi być wyższa od obecnej.',
    saleTitle: 'Wyprzedaż', saleDescription: 'Wybrane modele w niższych cenach. Znajdź swoją torebkę wśród aktualnych okazji.',
    previewProduct: 'Ten model nie jest dostępny do zamówienia.', source: 'Źródło zdjęcia',
    sections: { backpacks: 'Plecaki', bags: 'Torebki', 'small-bags': 'Małe torebki i dodatki', 'shoulder-bags': 'Torebki na ramię' },
  },
  uk: {
    catalog: 'Колекції', title: 'Оберіть свою колекцію',
    intro: 'На щодень, для особливого вечора або за останніми трендами. Почніть із колекції для себе.',
    order: 'Зробити замовлення',
    allModels: 'Усі моделі', back: 'До колекцій', sectionsLabel: 'Тип сумки', switchLabel: 'Змінити колекцію',
    empty: 'У цій частині колекції поки немає моделей. Оберіть інший тип або колекцію.',
    collectionLabel: 'Основна колекція', sectionLabel: 'Підкатегорія', unassigned: 'Оберіть колекцію',
    adminHint: 'Кожна модель належить до однієї колекції. SALE додатково показує моделі з указаною вищою попередньою ціною.',
    previousPrice: 'Попередня ціна (PLN)', saleHint: 'Залиште порожнім, якщо немає знижки. Попередня ціна має бути вищою за поточну.',
    saleTitle: 'Розпродаж', saleDescription: 'Обрані моделі за нижчими цінами. Знайдіть свою сумку серед актуальних пропозицій.',
    previewProduct: 'Ця модель недоступна для замовлення.', source: 'Джерело фото',
    sections: { backpacks: 'Рюкзаки', bags: 'Сумки', 'small-bags': 'Маленькі сумки й аксесуари', 'shoulder-bags': 'Сумки на плече' },
  },
  en: {
    catalog: 'Collections', title: 'Choose your collection',
    intro: 'For everyday plans, a special evening or a fresh take on style. Start with the collection that suits you.',
    order: 'Place an order',
    allModels: 'All models', back: 'Back to collections', sectionsLabel: 'Bag type', switchLabel: 'Switch collection',
    empty: 'There are no models in this part of the collection yet. Choose another type or collection.',
    collectionLabel: 'Primary collection', sectionLabel: 'Subcategory', unassigned: 'Choose a collection',
    adminHint: 'Each model belongs to one collection. SALE also includes models with a higher previous price.',
    previousPrice: 'Previous price (PLN)', saleHint: 'Leave blank when there is no promotion. The previous price must exceed the current price.',
    saleTitle: 'Sale', saleDescription: 'Selected models at lower prices. Find your bag among the current offers.',
    previewProduct: 'This model is unavailable to order.', source: 'Photo source',
    sections: { backpacks: 'Backpacks', bags: 'Bags', 'small-bags': 'Small bags & accessories', 'shoulder-bags': 'Shoulder bags' },
  },
  de: {
    catalog: 'Kollektionen', title: 'Wählen Sie Ihre Kollektion',
    intro: 'Für den Alltag, einen besonderen Abend oder einen aktuellen Look. Entdecken Sie die passende Kollektion.',
    order: 'Bestellung aufgeben',
    allModels: 'Alle Modelle', back: 'Zu den Kollektionen', sectionsLabel: 'Taschenart', switchLabel: 'Kollektion wechseln',
    empty: 'In diesem Bereich gibt es noch keine Modelle. Wählen Sie eine andere Taschenart oder Kollektion.',
    collectionLabel: 'Hauptkollektion', sectionLabel: 'Unterkategorie', unassigned: 'Kollektion wählen',
    adminHint: 'Jedes Modell gehört zu einer Kollektion. SALE zeigt zusätzlich Modelle mit einem höheren bisherigen Preis.',
    previousPrice: 'Bisheriger Preis (PLN)', saleHint: 'Ohne Rabatt leer lassen. Der bisherige Preis muss über dem aktuellen Preis liegen.',
    saleTitle: 'Sale', saleDescription: 'Ausgewählte Modelle zu reduzierten Preisen. Entdecken Sie die aktuellen Angebote.',
    previewProduct: 'Dieses Modell ist nicht bestellbar.', source: 'Bildquelle',
    sections: { backpacks: 'Rucksäcke', bags: 'Taschen', 'small-bags': 'Kleine Taschen & Accessoires', 'shoulder-bags': 'Schultertaschen' },
  },
};
export function collectionText(locale: Locale, collection: CatalogCollection) {
  if (collection === 'sale') {
    const copy = CATALOG_COPY[locale];
    return { title: copy.saleTitle, tagline: copy.saleTitle, description: copy.saleDescription, summary: copy.saleDescription };
  }
  return COLLECTIONS_COPY[locale].items[collection];
}
