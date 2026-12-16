import type { Locale } from '@/lib/types';

export const ARCHIVE_PRICE_COPY: Record<Locale, { label: string; note: string; admin: string }> = {
  uk: { label: 'Орієнтовна ціна', note: 'Для моделей з орієнтовною ціною майстерня підтвердить можливість повторення та остаточну вартість перед оплатою.', admin: 'Ціна орієнтовна — потребує підтвердження' },
  pl: { label: 'Cena orientacyjna', note: 'Dla modeli z ceną orientacyjną pracownia potwierdzi możliwość ponownego uszycia i ostateczną cenę przed płatnością.', admin: 'Cena orientacyjna — wymaga potwierdzenia' },
  en: { label: 'Indicative price', note: 'For models with an indicative price, the atelier will confirm whether the model can be made again and its final price before payment.', admin: 'Indicative price — confirmation required' },
  de: { label: 'Unverbindlicher Richtpreis', note: 'Bei Modellen mit Richtpreis bestätigt das Atelier vor der Zahlung, ob eine erneute Anfertigung möglich ist und wie hoch der endgültige Preis ist.', admin: 'Richtpreis — Bestätigung erforderlich' },
};
