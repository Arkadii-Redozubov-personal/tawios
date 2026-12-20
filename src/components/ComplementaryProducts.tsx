'use client';
import Link from 'next/link';
import { ProductImage as Image } from './ProductImage';
import { resolveTranslation } from '@/i18n';
import { configuratorCopy } from '@/i18n/configurator-copy';
import { complementaryProducts, type ConfiguratorModel } from '@/lib/configurator';
import { formatDisplayPrice } from '@/lib/currency';
import type { Locale } from '@/lib/types';
import { useStore } from './StoreProvider';
export function ComplementaryProducts({ locale, model }: { locale: Locale; model?: ConfiguratorModel }) {
  const { products, cart, addToCart, removeFromCart, activeCurrency } = useStore();
  const list = complementaryProducts(products, model);
  const copy = configuratorCopy(locale);
  if (!list.length) return null;
  return <section className="space-y-4 border-t border-stone-200 pt-6"><h2 className="text-lg font-medium">{copy.accessories}</h2>{list.map(p => {
    const variant = p.variants.find(v => v.available)!;
    const added = cart.some(item => item.productId === p.id && item.variantId === variant.id && !item.configuration);
    const photo = variant.images.find(i => i.role !== 'editorial') ?? variant.images[0];
    return <div key={p.id} className="flex items-center gap-3 sm:gap-4 rounded-xl border border-stone-200 p-3 bg-white">
      {photo && <Link href={`/${locale}/product/${p.slug}`} aria-label={resolveTranslation(p.name, locale)} className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-lg bg-stone-50"><Image src={photo.url} alt={resolveTranslation(p.name, locale)} fill sizes="(min-width: 640px) 80px, 64px" className="object-cover" /></Link>}
      <div className="min-w-0 flex-1"><Link href={`/${locale}/product/${p.slug}`} className="text-xs sm:text-sm font-medium leading-relaxed hover:underline">{resolveTranslation(p.name, locale)}</Link><p className="mt-1 text-[11px] text-stone-500">{resolveTranslation(variant.colorName, locale)}</p><p className="mt-2 text-sm font-semibold">{formatDisplayPrice(p.basePricePln, activeCurrency, locale, '≈').formatted}</p></div>
      <button type="button" aria-pressed={added} aria-label={`${added ? copy.accessoryRemove : copy.accessoryAdd}: ${resolveTranslation(p.name, locale)}`} onClick={() => added ? removeFromCart(p.id, variant.id) : addToCart(p.id, p.slug, variant.id)} className="shrink-0 rounded-full border border-stone-400 px-3 py-2.5 text-xs hover:bg-stone-100 transition-colors">{added ? copy.accessoryRemove : copy.accessoryAdd}</button>
    </div>;
  })}</section>;
}
