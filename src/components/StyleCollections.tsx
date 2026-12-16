'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CATALOG_COPY, collectionText } from '@/i18n/catalog-copy';
import { catalogHref, CATALOG_COLLECTIONS, COLLECTION_COVERS } from '@/lib/collections';
import type { Locale } from '@/lib/types';
import { RevealCard } from './RevealCard';

export function StyleCollections({ locale, standalone = false }: { locale: Locale; standalone?: boolean }) {
  const copy = CATALOG_COPY[locale];
  const Heading = standalone ? 'h1' : 'h2';
  return <section id="collections" aria-labelledby="style-collections-heading" className="py-12 sm:py-18 bg-white scroll-mt-24">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <RevealCard direction="up" className="h-auto mb-10 space-y-4 max-w-2xl">
        <Heading id="style-collections-heading" className="font-display text-4xl sm:text-5xl leading-tight">{copy.title}</Heading>
        <p className="text-sm sm:text-base leading-relaxed text-[#666]">{copy.intro}</p>
      </RevealCard>
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
        {CATALOG_COLLECTIONS.map((collection, index) => {
          const item = collectionText(locale, collection);
          return <RevealCard key={collection} index={index} columns={4} direction="up">
            <Link href={catalogHref(locale, { collection })} aria-label={`${copy.catalog}: ${collection.toUpperCase()}`}
              className="group flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[6px] bg-[#F5F5F5]">
                <Image src={COLLECTION_COVERS[collection]} alt={`${collection.toUpperCase()} — ${item.tagline}`} fill
                  sizes="(max-width: 479px) 100vw, (max-width: 1023px) 50vw, 25vw" className="object-cover tawios-zoom-media tawios-zoom-target" />
                {collection === 'sale' && <span className="absolute top-4 left-4 rounded-full bg-white px-3 py-1 text-[10px] tracking-widest font-semibold">SALE</span>}
              </div>
              <div className="pt-5 flex flex-col flex-1 items-start">
                <div className="flex w-full items-center justify-between gap-2">
                  <h3 className="font-display text-2xl sm:text-3xl tracking-[0.04em]">{collection.toUpperCase()}</h3>
                  <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-[#666]">{item.tagline}</p>
                <p className="mt-3 text-sm text-[#666] leading-relaxed">{item.summary}</p>
              </div>
            </Link>
          </RevealCard>;
        })}
      </div>
    </div>
  </section>;
}
