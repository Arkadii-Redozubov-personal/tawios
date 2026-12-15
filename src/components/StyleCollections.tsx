'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { COLLECTIONS_COPY } from '@/i18n/collections-copy';
import { catalogHref, COLLECTION_COVERS, filterCollectionProducts } from '@/lib/collections';
import { COLLECTION_IDS, type Locale } from '@/lib/types';
import { useStore } from './StoreProvider';
import { RevealCard } from './RevealCard';

export function StyleCollections({ locale }: { locale: Locale }) {
  const { products } = useStore();
  const copy = COLLECTIONS_COPY[locale];
  const collections = COLLECTION_IDS.filter((collection) => filterCollectionProducts(products, { collection }).length > 0);
  if (!collections.length) return null;

  return <section id="collections" aria-labelledby="style-collections-heading" className="py-16 sm:py-20 bg-white scroll-mt-24">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <RevealCard direction="up" className="h-auto mb-9 space-y-3 max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#666666]">{copy.label}</p>
        <h2 id="style-collections-heading" className="font-display text-3xl sm:text-4xl font-bold">{copy.heading}</h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#555555]">{copy.intro}</p>
      </RevealCard>
      <div className="grid sm:grid-cols-3 gap-8 sm:gap-6">
        {collections.map((collection, index) => {
          const item = copy.items[collection];
          return <RevealCard key={collection} index={index} columns={3} direction="up">
            <Link href={catalogHref(locale, { collection })} aria-label={`${copy.view}: ${collection.toUpperCase()}`}
              className="group flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black rounded-[10px]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[10px] bg-[#F5F5F5]">
                <Image src={COLLECTION_COVERS[collection]} alt={`${collection.toUpperCase()} — ${item.tagline}`} fill
                  sizes="(max-width: 639px) 100vw, 33vw" className="object-cover tawios-zoom-media tawios-zoom-target" />
              </div>
              <div className="pt-5 flex flex-col flex-1 items-start">
                <h3 className="font-display text-3xl tracking-[0.04em]">{collection.toUpperCase()}</h3>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.13em]">{item.tagline}</p>
                <p className="mt-3 mb-5 text-sm text-[#666666] leading-relaxed">{item.summary}</p>
                <span className="mt-auto inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] border-b border-black pb-1.5">
                  {copy.view}<ArrowRight aria-hidden="true" className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </RevealCard>;
        })}
      </div>
    </div>
  </section>;
}
