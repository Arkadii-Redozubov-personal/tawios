'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { type Dictionary } from '@/i18n';
import type { CatalogCollection, Locale } from '@/lib/types';
import { CATALOG_COPY, collectionText } from '@/i18n/catalog-copy';
import { filterCollectionProducts, isCatalogCollection, CATALOG_COLLECTIONS } from '@/lib/collections';
import { NAV_BAG_TYPES, catalogProductType, navigationCopy } from '@/lib/catalog-navigation';
import { CatalogDropdown } from './CatalogDropdown';
import { useStore } from './StoreProvider';
import { ProductCard } from './ProductCard';
import { CustomOrderSection } from './CustomOrderSection';

export function ShopJourney({ locale, dict, initialCollection }: { locale: Locale; dict: Dictionary; initialCollection?: CatalogCollection }) {
  const { products, configurator } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const router = useRouter();
  const query = useSearchParams();
  const requested = query.get('view');
  const collection = isCatalogCollection(requested) ? requested : initialCollection;
  const requestedType = query.get('type');
  const type = requestedType && [...NAV_BAG_TYPES, 'accessories'].includes(requestedType) ? requestedType : undefined;
  const color = query.get('color') ?? 'all';
  const sort = query.get('sort') ?? 'featured';
  const copy = CATALOG_COPY[locale];
  const nav = navigationCopy(locale);
  const intro = collection ? collectionText(locale, collection) : undefined;
  const base = filterCollectionProducts(products, { collection }).filter(p => !type || catalogProductType(p, configurator) === type);
  const visible = base.filter(p => color === 'all' || p.variants.some(v => v.colorHex.toLowerCase() === color)).sort((a, b) => sort === 'price-asc' ? a.basePricePln - b.basePricePln : sort === 'price-desc' ? b.basePricePln - a.basePricePln : (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
  const collectionHref = (id: CatalogCollection) => {
    // Keep a useful type filter, but do not carry a backpack filter into evening bags.
    const compatible = type && filterCollectionProducts(products, { collection: id }).some(p => catalogProductType(p, configurator) === type);
    return `/${locale}/shop?view=${id}${compatible ? `&type=${type}` : ''}`;
  };
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(query.toString());
    if (value === 'all' || value === 'featured') next.delete(key); else next.set(key, value);
    if (key === 'view' || key === 'type') next.delete('color');
    if (key === 'type' && value === 'accessories') next.delete('view');
    router.replace(`/${locale}/shop${next.size ? `?${next}` : ''}`, { scroll: false });
  };
  const dropdown = (id: string, label: string, value: string, options: { value: string; label: string }[]) => <CatalogDropdown label={label} value={value} options={options} open={open === id} onOpenChange={value => setOpen(value ? id : null)} onChange={value => change(id, value)} />;
  const plural = new Intl.PluralRules(locale).select(visible.length);
  const count = plural === 'one' ? dict.shop.countSingle : plural === 'few' ? dict.shop.countFew : dict.shop.countPlural;
  return <div className="bg-white">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-10 pb-10 space-y-6">
      <h1 className="font-display text-3xl sm:text-5xl">{collection ? collection.toUpperCase() : copy.catalog}{intro && <span className="block mt-2 font-sans text-sm sm:text-base font-normal text-stone-500">{intro.tagline}</span>}{type && <span className="block mt-2 text-sm font-sans font-normal text-stone-500">{type === 'accessories' ? dict.categories.wallets : nav[type as typeof NAV_BAG_TYPES[number]]}</span>}</h1>
      <nav aria-label={copy.switchLabel} className="flex flex-wrap gap-4 text-xs border-b border-stone-200">
        <Link href={`/${locale}/shop${type ? `?type=${type}` : ''}`} aria-current={!collection ? 'page' : undefined} className={`py-3 border-b ${!collection ? 'border-black' : 'border-transparent text-stone-500'}`}>{nav.all}</Link>
        {CATALOG_COLLECTIONS.map(id => <Link key={id} href={collectionHref(id)} aria-current={collection === id ? 'page' : undefined} className={`py-3 border-b ${collection === id ? 'border-black' : 'border-transparent text-stone-500'}`}>{id.toUpperCase()}</Link>)}
      </nav>
      <div className="grid grid-cols-2 gap-2 sm:gap-4 max-w-xl">
        {dropdown('type', copy.sectionsLabel, type ?? 'all', [{ value: 'all', label: nav.all }, ...NAV_BAG_TYPES.map(id => ({ value: id, label: nav[id] })), { value: 'accessories', label: dict.categories.wallets }])}
        {dropdown('sort', dict.shop.sortLabel, sort, [{ value: 'featured', label: dict.shop.sortFeatured }, { value: 'price-asc', label: dict.shop.sortPriceAsc }, { value: 'price-desc', label: dict.shop.sortPriceDesc }])}
      </div>
      <div className="flex items-center justify-between gap-3"><p aria-live="polite" className="text-xs text-stone-500">{visible.length} {count}</p>{(collection || type || color !== 'all') && <Link href={`/${locale}/shop`} className="text-xs underline underline-offset-4">{nav.clear}</Link>}</div>
      {visible.length ? <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-7 sm:gap-y-10">{visible.map(p => <ProductCard key={`${p.id}:${color}`} product={p} locale={locale} dict={dict} initialVariantId={color !== 'all' ? p.variants.find(v => v.colorHex.toLowerCase() === color)?.id : undefined} />)}</div> : <div className="py-12 space-y-4 text-center"><p className="text-sm text-stone-500">{copy.empty}</p><Link href={`/${locale}/shop`} className="text-sm underline underline-offset-4">{nav.clear}</Link></div>}
    </div>
    {intro && <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8"><div className="max-w-3xl border-t border-stone-200 pt-8 space-y-4"><h2 className="font-display text-2xl sm:text-3xl">{intro.title}</h2><p className="text-sm sm:text-base leading-relaxed text-stone-500">{intro.description}</p></div></section>}
    <CustomOrderSection locale={locale} dict={dict} collection={collection} />
  </div>;
}
