import type { Dictionary } from '@/i18n';
import type { CatalogCollection, Locale } from '@/lib/types';
import { ShopJourney } from './ShopJourney';

// Collection URLs share the same filters and grid as the main shop.
export function ShopCatalogView({ locale, dict, collection }: {
  locale: Locale; dict: Dictionary; collection: CatalogCollection;
}) {
  return <ShopJourney locale={locale} dict={dict} initialCollection={collection} />;
}
