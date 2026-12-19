'use client';

import { OrderLink } from './OrderLink';
import { configuratorCopy } from '@/i18n/configurator-copy';
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, CheckCircle2, Instagram } from 'lucide-react';
import { resolveTranslation, type Dictionary } from '@/i18n';
import type { CatalogCollection, Locale } from '@/lib/types';
import { COLLECTION_ORDER_PHOTOS, isProductCollection } from '@/lib/collections';
import { submitInquiry } from '@/lib/submit-inquiry';
import { SERVER_COPY } from '@/i18n/server-copy';
import { RevealCard } from './RevealCard';
import { useStore } from './StoreProvider';

export function CustomOrderSection({ locale, dict, initialModel = '', collection }: { locale: Locale; dict: Dictionary; initialModel?: string; collection?: CatalogCollection }) {
  const photo = COLLECTION_ORDER_PHOTOS[collection ?? 'elegant'];
  const { backend, storeSettings } = useStore();
  // Made-to-order inquiry state (105.Store /shop/ custom sewing section)
  const [customName, setCustomName] = useState('');
  const [customContact, setCustomContact] = useState('');
  const [customModel, setCustomModel] = useState(initialModel);
  const [customComment, setCustomComment] = useState('');
  const [customError, setCustomError] = useState('');
  const [customSent, setCustomSent] = useState(false);

  const customFormReady =
    customName.trim().length >= 2 && customContact.trim().length >= 4;

  const [pending, setPending] = useState(false);
  const copy = SERVER_COPY[locale];

  async function handleCustomOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (!customFormReady) {
      setCustomError(dict.checkout.validationHeading);
      return;
    }
    setCustomError('');
    setPending(true);
    try {
      await submitInquiry({ kind: 'custom_order', locale, name: customName, contact: customContact, model: customModel, message: customComment });
      setCustomSent(true);
    } catch { setCustomError(copy.error); }
    finally { setPending(false); }
  }

  useEffect(() => { setCustomModel(initialModel); }, [initialModel]);
  return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 sm:pt-20 sm:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          {/* Left Column: Elevated Pure-White Editorial Photo Card */}
          <RevealCard direction="left" delayMs={0} className="h-auto">
            <div className="bg-white rounded-[16px] p-3.5 sm:p-4 pb-6 sm:pb-8 shadow-[0_12px_36px_rgba(0,0,0,0.06)] border border-[#F2F2F2]">
              <div className="relative aspect-[4/4.6] rounded-[11px] overflow-hidden bg-[#F5F5F5]">
                <Image
                  src={photo.src}
                  alt={resolveTranslation(photo.alt, locale)}
                  fill
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
              </div>
              <div className="pt-5 sm:pt-6 px-3 text-center space-y-2">
                <p className="text-sm sm:text-[15px] text-[#7A7A7A]">
                  {dict.shop.customOrder.cardLine1}
                </p>
                <p className="text-[15px] sm:text-base font-bold uppercase tracking-[0.04em] text-[#111111]">
                  {dict.shop.customOrder.cardLine2}
                </p>
              </div>
            </div>
          </RevealCard>

          {/* Right Column: Copy, Direct Instagram Contact & Borderless Soft-Fill Form */}
          <RevealCard direction="up" delayMs={110} className="h-auto space-y-5 lg:pt-2">

            <h2 className="font-sans font-normal text-[26px] sm:text-[32px] leading-[1.24] tracking-[-0.015em] text-[#111111]">
              {dict.shop.customOrder.title}
            </h2>

            <p className="text-sm sm:text-[15px] text-[#4A4A4A] leading-[1.6]">
              {dict.shop.customOrder.body1}
            </p>

            <p className="text-sm sm:text-[15px] font-medium text-[#222222] leading-[1.6]">
              {dict.shop.customOrder.body2}
            </p>

            <OrderLink locale={locale} collection={isProductCollection(collection) ? collection : undefined} className="inline-flex items-center gap-3 rounded-full px-6 py-3 bg-[#111] text-white text-sm">{configuratorCopy(locale).title}<ArrowRight className="w-4 h-4" /></OrderLink>
            <div className="pt-1">
              <a
                href={storeSettings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 group"
              >
                <span className="w-8 h-8 rounded-full bg-[#111111] group-hover:bg-[#333333] text-white flex items-center justify-center transition-colors shrink-0">
                  <Instagram className="w-4 h-4" strokeWidth={1.7} />
                </span>
                <span className="text-sm sm:text-[15px] font-medium text-[#111111] group-hover:text-[#555555] transition-colors">
                  {storeSettings.instagramHandle}
                </span>
              </a>
            </div>

            {customSent ? (
              <div className="pt-2">
                <div className="inline-flex items-center gap-3 px-6 py-4 rounded-[18px] bg-[#F5F5F5] border border-[#111111] text-sm font-medium text-[#111111]">
                  <CheckCircle2 className="w-5 h-5 text-[#111111] shrink-0" />
                  <span>{backend === 'firebase' ? copy.formSuccess : copy.demoForm}</span>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleCustomOrderSubmit}
                noValidate
                className="space-y-3 pt-1"
              >
                {customError && (
                  <p id="custom-order-error" role="alert" className="text-xs font-semibold text-[#111111]">
                    {customError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    id="shop-custom-name"
                    required maxLength={120} aria-invalid={Boolean(customError && customName.trim().length < 2)} aria-describedby={customError ? "custom-order-error" : undefined}
                    name="customName"
                    type="text"
                    autoComplete="name"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={dict.shop.customOrder.namePlaceholder}
                    aria-label={dict.shop.customOrder.namePlaceholder}
                    className="w-full h-12 px-5 rounded-full bg-[#F5F5F5] text-sm text-[#111111] placeholder:text-[#9A9A9A] focus:bg-[#EFEFEF] focus:outline-none transition-colors"
                  />
                  <input
                    id="shop-custom-contact"
                    name="customContact"
                    required maxLength={180} aria-invalid={Boolean(customError && customContact.trim().length < 4)} aria-describedby={customError ? "custom-order-error" : undefined}
                    type="text"
                    autoComplete="email"
                    value={customContact}
                    onChange={(e) => setCustomContact(e.target.value)}
                    placeholder={dict.shop.customOrder.contactPlaceholder}
                    aria-label={dict.shop.customOrder.contactPlaceholder}
                    className="w-full h-12 px-5 rounded-full bg-[#F5F5F5] text-sm text-[#111111] placeholder:text-[#9A9A9A] focus:bg-[#EFEFEF] focus:outline-none transition-colors"
                  />
                </div>

                <input
                  id="shop-custom-model" maxLength={180}
                  name="customModel"
                  type="text"
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  placeholder={dict.shop.customOrder.modelPlaceholder}
                  aria-label={dict.shop.customOrder.modelPlaceholder}
                  className="w-full h-12 px-5 rounded-full bg-[#F5F5F5] text-sm text-[#111111] placeholder:text-[#9A9A9A] focus:bg-[#EFEFEF] focus:outline-none transition-colors"
                />

                <textarea
                  id="shop-custom-comment" maxLength={1000}
                  name="customComment"
                  rows={3}
                  value={customComment}
                  onChange={(e) => setCustomComment(e.target.value)}
                  placeholder={dict.shop.customOrder.commentPlaceholder}
                  aria-label={dict.shop.customOrder.commentPlaceholder}
                  className="w-full px-5 py-3.5 rounded-[18px] bg-[#F5F5F5] text-sm text-[#111111] placeholder:text-[#9A9A9A] focus:bg-[#EFEFEF] focus:outline-none transition-colors resize-y"
                />

                <div className="pt-1">
                  <button
                    type="submit"
                  disabled={pending}
                    className={`w-full sm:w-[340px] h-[54px] px-7 rounded-full inline-flex items-center justify-center gap-2.5 text-sm font-medium border transition-colors duration-250 ${
                      customFormReady
                        ? 'bg-[#111111] border-[#111111] text-white hover:bg-white hover:text-[#111111]'
                        : 'bg-[#696969] border-[#696969] text-white hover:bg-white hover:text-[#111111] hover:border-[#D4D4D4]'
                    }`}
                  >
                    <span>{dict.shop.customOrder.submit}</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.7} />
                  </button>
                </div>
              </form>
            )}
          </RevealCard>
        </div>
      </section>
  );
}
