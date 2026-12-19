export const ORDER_STATUSES = ['demo_new', 'demo_in_review', 'demo_in_progress', 'demo_ready', 'demo_shipped', 'demo_completed', 'demo_cancelled'] as const;
export const STATUS_NAMES = {
  uk: ['Нова заявка', 'На розгляді', 'У роботі', 'Готове', 'Відправлено', 'Завершено', 'Скасовано'],
  en: ['New request', 'Under review', 'In progress', 'Ready', 'Shipped', 'Completed', 'Cancelled'],
  pl: ['Nowe zgłoszenie', 'Weryfikacja', 'W realizacji', 'Gotowe', 'Wysłane', 'Zakończono', 'Anulowano'],
  de: ['Neue Anfrage', 'In Prüfung', 'In Bearbeitung', 'Bereit', 'Versendet', 'Abgeschlossen', 'Storniert'],
};
