'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Dictionary } from '@/i18n';
import { CATALOG_COPY, collectionText } from '@/i18n/catalog-copy';
import type { CatalogCollection, CatalogSection, Locale } from '@/lib/types';
import { catalogHref, CATALOG_COLLECTIONS, COLLECTION_SECTIONS, filterCollectionProducts } from '@/lib/collections';
import { useStore } from './StoreProvider';
import { ProductCard } from './ProductCard';
import { RevealCard } from './RevealCard';
import { CustomOrderSection } from './CustomOrderSection';
import { CatalogDropdown } from './CatalogDropdown';

type SortOption = 'featured' | 'price-asc' | 'price-desc';
export function ShopCatalogView({ locale, dict, collection, section }: {
  locale: Locale; dict: Dictionary; collection: CatalogCollection; section?: CatalogSection;
}) {
  const { products } = useStore();
  const router = useRouter();
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [openFilter, setOpenFilter] = useState<'section' | 'sort' | null>(null);
  const copy = CATALOG_COPY[locale];
  const intro = collectionText(locale, collection);
  const sections = COLLECTION_SECTIONS[collection];
  const filtered = useMemo(() => {
    const list = filterCollectionProducts(products, { collection, section });
    return list.sort((a, b) => sortBy === 'price-asc' ? a.basePricePln - b.basePricePln :
      sortBy === 'price-desc' ? b.basePricePln - a.basePricePln : (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
  }, [products, collection, section, sortBy]);
  const plural = new Intl.PluralRules(locale).select(filtered.length);
  const countLabel = plural === 'one' ? dict.shop.countSingle : plural === 'few' ? dict.shop.countFew : dict.shop.countPlural;
  const sortOptions = [
    { value: 'featured', label: dict.shop.sortFeatured },
    { value: 'price-asc', label: dict.shop.sortPriceAsc },
    { value: 'price-desc', label: dict.shop.sortPriceDesc },
  ];
  return <div className="bg-white">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-3 sm:pb-6">
      <h1 className="font-display text-[26px] sm:text-4xl leading-tight mb-3 sm:mb-6">
        {collection.toUpperCase()}<span className="hidden sm:inline"> — </span>
        <span className="block mt-1 font-sans text-sm font-normal text-[#777] sm:inline sm:mt-0 sm:font-display sm:text-4xl sm:text-black">{intro.tagline}</span>
      </h1>
      <nav aria-label={copy.switchLabel} className="grid grid-cols-4 sm:flex sm:flex-wrap gap-x-2 sm:gap-x-6 sm:gap-y-3">
        {CATALOG_COLLECTIONS.map((id) => <Link key={id} href={catalogHref(locale, { collection: id })}
          aria-current={collection === id ? 'page' : undefined}
          className={`inline-flex min-h-10 sm:min-h-11 items-center justify-center sm:justify-start py-2 text-[11px] sm:text-sm tracking-[0.08em] sm:tracking-[0.12em] font-semibold border-b ${collection === id ? 'border-black text-black' : 'border-transparent text-[#666] hover:text-black'}`}>
          {id.toUpperCase()}
        </Link>)}
      </nav>

    </div>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-14">
      <div className="relative sm:hidden flex gap-2 pb-3 mb-3 border-b border-[#eaeaea]">
        {sections.length > 0 && <CatalogDropdown key={collection} label={copy.sectionsLabel} value={section ?? 'all'}
          options={(['all', ...sections] as const).map((id) => ({ value: id, label: id === 'all' ? copy.allModels : copy.sections[id] }))}
          open={openFilter === 'section'} onOpenChange={(open) => setOpenFilter(open ? 'section' : null)}
          onChange={(value) => router.push(catalogHref(locale, { collection, section: value as CatalogSection | 'all' }))} />}
        <CatalogDropdown label={dict.shop.sortLabel} value={sortBy} options={sortOptions}
          open={openFilter === 'sort'} onOpenChange={(open) => setOpenFilter(open ? 'sort' : null)}
          onChange={(value) => setSortBy(value as SortOption)} />
      </div>
      <div className="hidden sm:flex sm:flex-row sm:items-center justify-between gap-5 border-y border-[#eaeaea] py-5 mb-8">
        {sections.length > 0 ? <nav aria-label={copy.sectionsLabel} className="flex flex-wrap gap-2">
          {(['all', ...sections] as const).map((id) => <Link key={id}
            href={catalogHref(locale, { collection, section: id })} aria-current={(section ?? 'all') === id ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-xs ${id === (section ?? 'all') ? 'border-black bg-black text-white' : 'border-[#ddd] text-[#666] hover:border-black'}`}>
            {id === 'all' ? copy.allModels : copy.sections[id]}
          </Link>)}
        </nav> : <span aria-live="polite" className="text-xs text-[#666]">{filtered.length} {countLabel}</span>}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="catalog-sort" className="text-[11px] text-[#666]">{dict.shop.sortLabel}</label>
          <select id="catalog-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)} className="text-xs bg-white border border-[#ddd] rounded-full py-2 px-3 max-w-full">
            <option value="featured">{dict.shop.sortFeatured}</option><option value="price-asc">{dict.shop.sortPriceAsc}</option><option value="price-desc">{dict.shop.sortPriceDesc}</option>
          </select>
        </div>
      </div>
      <p aria-live="polite" className={`${sections.length > 0 ? '' : 'sm:hidden'} text-[11px] sm:text-xs text-[#777] mb-3 sm:mb-6`}>{filtered.length} {countLabel}</p>
      {filtered.length ? <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-7 sm:gap-y-10">
        {filtered.map((product, index) => <RevealCard key={product.id} index={index} columns={4} speed="fast"><ProductCard product={product} locale={locale} dict={dict} /></RevealCard>)}
      </div> : <div className="py-16 text-center space-y-6"><p className="text-[#666]">{copy.empty}</p>
        <Link href={sections.length && section ? catalogHref(locale, { collection }) : catalogHref(locale)} className="inline-block border-b border-black text-xs pb-1">{section ? copy.allModels : copy.back}</Link>
      </div>}
    </div>
    <section aria-labelledby="collection-description-title" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
      <div className="max-w-3xl border-t border-[#eaeaea] pt-8 space-y-4">
        <h2 id="collection-description-title" className="font-display text-2xl sm:text-3xl">{intro.title}</h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#666]">{intro.description}</p>
      </div>
    </section>
    <CustomOrderSection locale={locale} dict={dict} collection={collection} />
  </div>;
}
