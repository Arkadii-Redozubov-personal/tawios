'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, Instagram, Mail, User } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/lib/types';
import { TawiosLogo } from '@/components/TawiosLogo';
import { useStore } from '@/components/StoreProvider';

interface FooterProps {
  locale: Locale;
  dict: Dictionary;
}

/**
 * Exact 105.Store matte black (#000000) 3-column asymmetric footer:
 * - Col 1 (~42%): larger inverted white TAWIOS wordmark + manifesto + #1C1C1C social icon pill (no standalone handle text)
 * - Col 2 (~25%): КЛІЄНТАМ uppercase heading + muted clean links
 * - Full-height vertical hairline (rgba(255,255,255,0.14)) dividing Col 2 and Col 3
 * - Col 3 (~33%): КОНТАКТИ + Poland location + worldwide shipping + explicit `Instagram: @_tawios_` link
 * - Bottom copyright bar with legal links on the right
 */
export function Footer({ locale, dict }: FooterProps) {
  const { storeSettings } = useStore();

  return (
    <footer className="bg-[#000000] text-white border-t border-white/14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Column 1: Brand Statement + Social Pill */}
          <div className="lg:col-span-5 py-12 sm:py-16 lg:pr-10 space-y-6">
            <TawiosLogo inverted className="text-3xl sm:text-[36px] tracking-[0.22em]" />
            <p className="text-sm sm:text-[15px] text-white/90 leading-relaxed max-w-sm">
              {dict.footer.statement}
            </p>
            <div className="pt-1">
              <div className="inline-flex items-center gap-4 px-5 py-2.5 rounded-full bg-[#1C1C1C]">
                <a
                  href={storeSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Instagram ${storeSettings.instagramHandle}`}
                  className="text-white hover:text-[#BDBDBD] transition-colors"
                >
                  <Instagram className="w-[18px] h-[18px]" strokeWidth={1.7} />
                </a>
                <Link
                  href={`/${locale}/contact`}
                  aria-label={dict.nav.contact}
                  className="text-white hover:text-[#BDBDBD] transition-colors"
                >
                  <Mail className="w-[18px] h-[18px]" strokeWidth={1.7} />
                </Link>
                <Link
                  href={`/${locale}/wishlist`}
                  aria-label={dict.nav.wishlist}
                  className="text-white hover:text-[#BDBDBD] transition-colors"
                >
                  <Heart className="w-[17px] h-[17px]" strokeWidth={1.7} />
                </Link>
                <Link
                  href={`/${locale}/account`}
                  aria-label={dict.nav.account}
                  className="text-white hover:text-[#BDBDBD] transition-colors"
                >
                  <User className="w-[17px] h-[17px]" strokeWidth={1.7} />
                </Link>
              </div>
            </div>
          </div>

          {/* Column 2: For Clients */}
          <div className="lg:col-span-3 py-10 lg:py-16 lg:px-8 border-t lg:border-t-0 border-white/12">
            <h2 className="text-[13px] font-medium uppercase tracking-[0.16em] text-[#D4D4D4] mb-6 font-sans">
              {dict.footer.navigationTitle}
            </h2>
            <ul className="space-y-3.5 text-sm text-[#9E9E9E]">
              <li>
                <Link href={`/${locale}/shop`} className="hover:text-white transition-colors">
                  {dict.nav.shop}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/workshops`} className="hover:text-white transition-colors">
                  {dict.nav.workshops}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/about`} className="hover:text-white transition-colors">
                  {dict.topBar.about}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/track-order`} className="hover:text-white transition-colors">
                  {dict.nav.trackOrder}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/legal/delivery-returns`} className="hover:text-white transition-colors">
                  {dict.footer.legalLinks.delivery}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/contact`} className="hover:text-white transition-colors">
                  {dict.nav.contact}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/account`} className="hover:text-white transition-colors">
                  {dict.nav.account}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contacts — separated by full-height vertical hairline */}
          <div className="lg:col-span-4 py-10 lg:py-16 lg:pl-10 border-t lg:border-t-0 lg:border-l border-white/14 space-y-6">
            <h2 className="text-[13px] font-medium uppercase tracking-[0.16em] text-[#D4D4D4] font-sans">
              {dict.footer.connectTitle}
            </h2>

            <div className="space-y-2 text-sm text-[#9E9E9E]">
              <p className="text-white font-medium">{dict.contact.studioLocationValue}</p>
              <p>{dict.contact.hoursValue}</p>
              <a
                href={storeSettings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-white/90 hover:text-white underline underline-offset-4 pt-1"
              >
                Instagram: {storeSettings.instagramHandle}
              </a>
            </div>

            <div className="pt-2 space-y-2.5">
              <p className="text-[15px] text-white leading-snug">
                {dict.footer.atelierMotto}
              </p>
              <p className="text-xs text-[#8C8C8C]">
                {dict.footer.plannedPaymentsLabel}
              </p>

              {/* Supported Payment Method Card Badges */}
              <div
                className="flex flex-wrap items-center gap-1.5 pt-1.5"
                role="list"
                aria-label="Payment methods"
              >
                {/* 1. AMEX */}
                <span
                  role="listitem"
                  title="American Express"
                  className="inline-flex items-center justify-center w-[44px] h-[28px] rounded-[5px] bg-[#1F72CD] shrink-0"
                >
                  <svg viewBox="0 0 44 28" className="w-full h-full" aria-label="American Express">
                    <text
                      x="22"
                      y="17.5"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      fontWeight="800"
                      fontSize="9.5"
                      letterSpacing="0.4"
                    >
                      AMEX
                    </text>
                  </svg>
                </span>

                {/* 2. Apple Pay */}
                <span
                  role="listitem"
                  title="Apple Pay"
                  className="inline-flex items-center justify-center w-[44px] h-[28px] rounded-[5px] bg-white border border-[#E2E2E2] shrink-0"
                >
                  <svg viewBox="0 0 44 28" className="w-full h-full" aria-label="Apple Pay">
                    <path
                      d="M14.35 10.6c-.4.48-1.05.85-1.7.8-.08-.64.24-1.32.6-1.74.41-.48 1.12-.83 1.7-.85.07.67-.2 1.32-.6 1.79zm.59.91c-.94-.06-1.74.53-2.19.53-.45 0-1.13-.51-1.87-.49-.96.01-1.85.56-2.34 1.42-.99 1.72-.26 4.27.71 5.67.47.69 1.04 1.46 1.78 1.43.71-.03.99-.46 1.85-.46.86 0 1.11.46 1.86.44.77-.01 1.26-.7 1.73-1.39.55-.8.77-1.58.79-1.62-.02-.01-1.51-.58-1.53-2.3-.01-1.44 1.17-2.13 1.23-2.17-.68-1-1.73-1.11-2.02-1.16z"
                      fill="#111111"
                    />
                    <text
                      x="28"
                      y="17.8"
                      textAnchor="middle"
                      fill="#111111"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      fontWeight="600"
                      fontSize="9.5"
                      letterSpacing="-0.2"
                    >
                      Pay
                    </text>
                  </svg>
                </span>

                {/* 3. Google Pay */}
                <span
                  role="listitem"
                  title="Google Pay"
                  className="inline-flex items-center justify-center w-[44px] h-[28px] rounded-[5px] bg-white border border-[#E2E2E2] shrink-0"
                >
                  <svg viewBox="0 0 44 28" className="w-full h-full" aria-label="Google Pay">
                    <path
                      d="M17.2 14.2c0-.32-.03-.63-.08-.93h-4.12v1.76h2.36c-.1.54-.41 1-.87 1.31v1.09h1.41c.82-.76 1.3-1.88 1.3-3.23z"
                      fill="#4285F4"
                    />
                    <path
                      d="M13 18.5c1.18 0 2.17-.39 2.9-1.06l-1.41-1.09c-.39.26-.89.42-1.49.42-1.14 0-2.11-.77-2.46-1.81H9.08v1.13c.72 1.43 2.21 2.41 3.92 2.41z"
                      fill="#34A853"
                    />
                    <path
                      d="M10.54 14.96a2.62 2.62 0 0 1 0-1.67v-1.13H9.08a4.4 4.4 0 0 0 0 3.93l1.46-1.13z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M13 11.48c.64 0 1.22.22 1.67.65l1.26-1.26A4.22 4.22 0 0 0 13 9.75c-1.71 0-3.2.98-3.92 2.41l1.46 1.13c.35-1.04 1.32-1.81 2.46-1.81z"
                      fill="#EA4335"
                    />
                    <text
                      x="27.8"
                      y="17.6"
                      textAnchor="middle"
                      fill="#5F6368"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      fontWeight="500"
                      fontSize="9.5"
                    >
                      Pay
                    </text>
                  </svg>
                </span>

                {/* 4. Maestro */}
                <span
                  role="listitem"
                  title="Maestro"
                  className="inline-flex items-center justify-center w-[44px] h-[28px] rounded-[5px] bg-white border border-[#E2E2E2] shrink-0"
                >
                  <svg viewBox="0 0 44 28" className="w-full h-full" aria-label="Maestro">
                    <circle cx="17.5" cy="14" r="6.8" fill="#EB001B" />
                    <circle cx="26.5" cy="14" r="6.8" fill="#00A2E5" />
                    <path
                      d="M22 8.75a6.78 6.78 0 0 0-2.3 5.25c0 2.13.98 4.02 2.52 5.25A6.78 6.78 0 0 0 24.5 14c0-2.13-.98-4.02-2.5-5.25z"
                      fill="#7375CF"
                    />
                  </svg>
                </span>

                {/* 5. Mastercard */}
                <span
                  role="listitem"
                  title="Mastercard"
                  className="inline-flex items-center justify-center w-[44px] h-[28px] rounded-[5px] bg-white border border-[#E2E2E2] shrink-0"
                >
                  <svg viewBox="0 0 44 28" className="w-full h-full" aria-label="Mastercard">
                    <circle cx="17.5" cy="14" r="6.8" fill="#EB001B" />
                    <circle cx="26.5" cy="14" r="6.8" fill="#F79E1B" />
                    <path
                      d="M22 8.75a6.78 6.78 0 0 0-2.3 5.25c0 2.13.98 4.02 2.52 5.25A6.78 6.78 0 0 0 24.5 14c0-2.13-.98-4.02-2.5-5.25z"
                      fill="#FF5F00"
                    />
                  </svg>
                </span>

                {/* 6. VISA */}
                <span
                  role="listitem"
                  title="Visa"
                  className="inline-flex items-center justify-center w-[44px] h-[28px] rounded-[5px] bg-white border border-[#E2E2E2] shrink-0"
                >
                  <svg viewBox="0 0 44 28" className="w-full h-full" aria-label="Visa">
                    <text
                      x="22"
                      y="17.8"
                      textAnchor="middle"
                      fill="#1434CB"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      fontStyle="italic"
                      fontWeight="900"
                      fontSize="10.5"
                      letterSpacing="0.4"
                    >
                      VISA
                    </text>
                  </svg>
                </span>

                {/* 7. BLIK */}
                <span
                  role="listitem"
                  title="BLIK"
                  className="inline-flex items-center justify-center w-[44px] h-[28px] rounded-[5px] bg-[#141414] border border-white/25 shrink-0"
                >
                  <svg viewBox="0 0 44 28" className="w-full h-full" aria-label="BLIK">
                    <text
                      x="22.5"
                      y="19"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      fontWeight="800"
                      fontSize="12.5"
                      letterSpacing="-0.3"
                    >
                      blık
                    </text>
                    <circle cx="23.1" cy="7.6" r="1.75" fill="#E5243B" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="py-6 border-t border-white/14 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-[#9A9A9A]">
          <p>{dict.footer.copyright}</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href={`/${locale}/legal/terms`} className="hover:text-white transition-colors">
              {dict.footer.legalLinks.terms}
            </Link>
            <Link href={`/${locale}/legal/privacy`} className="hover:text-white transition-colors">
              {dict.footer.legalLinks.privacy}
            </Link>
            <Link href={`/${locale}/legal/cookies`} className="hover:text-white transition-colors">
              {dict.footer.legalLinks.cookies}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
