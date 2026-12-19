'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/lib/types';
import { submitInquiry } from '@/lib/submit-inquiry';
import { SERVER_COPY } from '@/i18n/server-copy';
import { CATALOG_COPY } from '@/i18n/catalog-copy';
import { useStore } from './StoreProvider';
import { StyleCollections } from './StyleCollections';
import { InstagramSection } from './InstagramSection';
import { RevealCard } from './RevealCard';
import { openCatalogNavigation } from '@/lib/catalog-navigation';

const HERO_CAMPAIGN_LOOKS = [
  {
    slug: 'quilted-flap-bag',
    image: '/images/hero/hero-campaign-1.webp',
    alt: 'Editorial fashion portrait with TAWIOS black quilted velvet flap bag and gold turn-lock clasp',
    objectPosition: 'object-[78%_18%] sm:object-[72%_18%] lg:object-center',
  },
  {
    slug: 'suede-sling-bag',
    image: '/images/hero/hero-campaign-2.webp',
    alt: 'Editorial lookbook featuring TAWIOS mist silver suede-feel crossbody sling bag over dark linen blazer',
    objectPosition: 'object-[76%_center] sm:object-[70%_center] lg:object-center',
  },
  {
    slug: 'boucle-sling-bag',
    image: '/images/hero/hero-campaign-3.webp',
    alt: 'Haute-atelier monochrome macro of TAWIOS curly pearl-grey bouclé textile and double silver metal zippers',
    objectPosition: 'object-[64%_center] sm:object-center',
  },
];

export function HomeView({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const catalogCopy = CATALOG_COPY[locale];
  const { backend } = useStore();
  const [heroIndex, setHeroIndex] = useState(0);
  const [instantSlide, setInstantSlide] = useState(false);
  const [timerCycle, setTimerCycle] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Bespoke shade consultation form state
  const [consultName, setConsultName] = useState('');
  const [consultContact, setConsultContact] = useState('');
  const [consultNote, setConsultNote] = useState('');
  const [consultError, setConsultError] = useState('');
  const [consultSent, setConsultSent] = useState(false);

  // Smooth automatic crossfade every 5.5s (resets cleanly whenever user clicks a bar)
  useEffect(() => {
    const id = window.setInterval(() => {
      setInstantSlide(false);
      setHeroIndex((prev) => (prev + 1) % HERO_CAMPAIGN_LOOKS.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [timerCycle]);

  function handleSelectHeroSlide(idx: number) {
    setInstantSlide(true);
    setHeroIndex(idx);
    setTimerCycle((c) => c + 1);
  }

  const [pending, setPending] = useState(false);
  const copy = SERVER_COPY[locale];

  async function handleConsultSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (consultName.trim().length < 2 || consultContact.trim().length < 4) {
      setConsultError(dict.checkout.validationHeading);
      return;
    }
    setConsultError('');
    setPending(true);
    try {
      await submitInquiry({ kind: 'consultation', locale, name: consultName, contact: consultContact, message: consultNote });
      setConsultSent(true);
    } catch { setConsultError(copy.error); }
    finally { setPending(false); }
  }

  return (
    <>
      {/* 1. Single-Image Full-Bleed Monochrome Editorial Hero with Smooth Auto-Crossfade */}
      <section className="relative w-full min-h-[580px] lg:min-h-[76vh] bg-[#0D0D0D] overflow-hidden flex items-end">
        <div className="absolute inset-0">
          {HERO_CAMPAIGN_LOOKS.map((look, idx) => {
            const isActive = idx === heroIndex;
            return (
              <div
                key={look.slug}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-opacity ease-in-out motion-reduce:transition-none ${
                  instantSlide ? 'duration-200' : 'duration-1000'
                } ${isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0'}`}
              >
                <Image
                  src={look.image}
                  alt={look.alt}
                  fill
                  priority={idx === 0}
                  sizes="100vw"
                  className={`object-cover ${look.objectPosition}`}
                />
              </div>
            );
          })}
          {/* Clean monochrome atmospheric scrims */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[2] bg-gradient-to-t from-black/72 via-black/22 to-black/5"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[2] bg-gradient-to-r from-black/58 via-black/18 to-transparent"
          />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-10 sm:pb-14 flex flex-col gap-10">
          <div className="max-w-xl space-y-5">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.65rem] font-bold text-white leading-[1.06] tracking-[-0.02em]">
              {dict.home.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-lg">
              {dict.home.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button" onClick={() => openCatalogNavigation('shop')}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-white hover:bg-[#EAEAEA] text-[#111111] text-xs font-semibold uppercase tracking-[0.16em] transition-colors duration-250"
              >
                <span>{catalogCopy.catalog}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.7} />
              </button>
              <button
                type="button" onClick={() => openCatalogNavigation('create')}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full border border-white/80 bg-black/25 backdrop-blur-xs text-white hover:bg-white hover:text-[#111111] text-xs font-semibold uppercase tracking-[0.16em] transition-colors duration-250"
              >
                <span>{catalogCopy.order}</span>
              </button>
            </div>
          </div>

          {/* Mauri Flat-Bar Pagination (click switches slide immediately) */}
          <div className="flex items-center justify-center gap-4 pt-1" role="tablist" aria-label="Hero slides">
            {HERO_CAMPAIGN_LOOKS.map((look, idx) => {
              const active = idx === heroIndex;
              return (
                <button
                  key={look.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${idx + 1} / ${HERO_CAMPAIGN_LOOKS.length}`}
                  onClick={() => handleSelectHeroSlide(idx)}
                  className="py-2 px-1 cursor-pointer group/dot"
                >
                  <span
                    className={`block h-[3px] rounded-full transition-all duration-300 ${
                      active
                        ? 'w-12 bg-white'
                        : 'w-9 bg-white/35 group-hover/dot:bg-white/75'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <StyleCollections locale={locale} />
    <section className="bg-[#f7f7f5] py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-10 md:gap-16 items-center">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[6px]"><Image src="/images/editorial/atelier-sewing.webp" alt={dict.home.atelierTitle} fill sizes="(max-width: 767px) 100vw, 50vw" className="object-cover" /></div>
        <div className="space-y-5 max-w-lg"><h2 className="font-display text-3xl sm:text-4xl">{dict.home.atelierTitle}</h2><p className="text-sm sm:text-base text-[#666] leading-relaxed">{dict.home.atelierText}</p>
          <Link href={`/${locale}/about`} className="inline-flex items-center gap-2 border-b border-black pb-1 text-xs uppercase tracking-widest">{dict.home.atelierMore}<ArrowRight className="w-3.5 h-3.5" /></Link>
        </div>
      </div>
    </section>
      {/* Questions and answers */}
      <section id="faq" className="py-16 sm:py-22 bg-white overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <RevealCard direction="up" delayMs={0} className="lg:col-span-5 h-auto">
              <div className="space-y-5">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111111] leading-tight">
                  {dict.home.faqTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#555555] leading-relaxed">
                  {dict.home.faqSubtitle}
                </p>
                <Link
                  href={`/${locale}/contact`}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#111111] hover:bg-[#333333] text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
                >
                  <span>{dict.home.faqCta}</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
                </Link>
              </div>
            </RevealCard>

            <div className="lg:col-span-7 border-t border-[#EAEAEA] divide-y divide-[#EAEAEA]">
              {dict.home.faqItems.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <RevealCard
                    key={item.q}
                    direction="up"
                    delayMs={idx * 80}
                    className="h-auto"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        aria-controls={`home-faq-${idx}`}
                        className="w-full py-5 flex items-center justify-between gap-4 text-left group"
                      >
                        <span className="text-sm sm:text-base font-semibold text-[#111111] group-hover:text-[#555555] transition-colors">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-[#111111] shrink-0 transition-transform duration-250 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          strokeWidth={1.6}
                        />
                      </button>
                      {isOpen && (
                        <p id={`home-faq-${idx}`} className="pb-5 pr-8 text-sm text-[#555555] leading-relaxed">
                          {item.a}
                        </p>
                      )}
                    </div>
                  </RevealCard>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 7. 105.Store Dark Instagram Gallery */}
      <InstagramSection dict={dict} />

      {/* 8. 105.Store Dark Monochrome Consultation Inquiry Band */}
      <section id="write-us" className="bg-[#0B0B0B] text-white py-14 sm:py-16 border-t border-white/12 overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <RevealCard direction="up" delayMs={0} className="lg:col-span-5 h-auto">
            <div className="space-y-3">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                {dict.home.consultTitle}
              </h2>
              <p className="text-sm text-[#A8A8A8] leading-relaxed">
                {dict.home.consultSubtitle}
              </p>
            </div>
          </RevealCard>

          <RevealCard direction="up" delayMs={120} className="lg:col-span-7 h-auto">
            {consultSent ? (
              <div className="inline-flex items-center gap-3 px-6 py-4 rounded-full bg-[#1C1C1C] border border-white/25 text-sm font-semibold text-white">
                <CheckCircle2 className="w-5 h-5 text-white shrink-0" />
                <span>{backend === 'firebase' ? copy.formSuccess : copy.demoForm}</span>
              </div>
            ) : (
              <form onSubmit={handleConsultSubmit} noValidate className="space-y-3">
                {consultError && (
                  <p id="consult-error" role="alert" className="text-xs font-semibold text-white/85">
                    {consultError}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    id="consult-name"
                    required maxLength={120} aria-invalid={Boolean(consultError && consultName.trim().length < 2)} aria-describedby={consultError ? "consult-error" : undefined}
                    name="consultName"
                    type="text"
                    autoComplete="name"
                    value={consultName}
                    onChange={(e) => setConsultName(e.target.value)}
                    placeholder={dict.home.consultPlaceholderName}
                    aria-label={dict.home.consultPlaceholderName}
                    className="px-5 py-3 rounded-full bg-[#1C1C1C] border border-white/18 text-white placeholder:text-[#9A9A9A] text-sm focus:border-white focus:outline-none"
                  />
                  <input
                    id="consult-contact"
                    required maxLength={180} aria-invalid={Boolean(consultError && consultContact.trim().length < 4)} aria-describedby={consultError ? "consult-error" : undefined}
                    name="consultContact"
                    type="text"
                    autoComplete="email"
                    value={consultContact}
                    onChange={(e) => setConsultContact(e.target.value)}
                    placeholder={dict.home.consultPlaceholderContact}
                    aria-label={dict.home.consultPlaceholderContact}
                    className="px-5 py-3 rounded-full bg-[#1C1C1C] border border-white/18 text-white placeholder:text-[#9A9A9A] text-sm focus:border-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="consult-note" maxLength={1000}
                    name="consultNote"
                    type="text"
                    value={consultNote}
                    onChange={(e) => setConsultNote(e.target.value)}
                    placeholder={dict.home.consultPlaceholderNote}
                    aria-label={dict.home.consultPlaceholderNote}
                    className="flex-1 px-5 py-3 rounded-full bg-[#1C1C1C] border border-white/18 text-white placeholder:text-[#9A9A9A] text-sm focus:border-white focus:outline-none"
                  />
                  <button
                    type="submit"
                  disabled={pending}
                    className="px-8 py-3 rounded-full bg-white hover:bg-[#E5E5E5] text-[#111111] text-xs font-bold uppercase tracking-[0.16em] transition-colors shrink-0"
                  >
                    {dict.home.consultSubmit}
                  </button>
                </div>
              </form>
            )}
          </RevealCard>
        </div>
      </section>
    </>
  );
}
