'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  Instagram,
  MapPin,
  Package,
  Search,
  Truck,
  Video,
} from 'lucide-react';
import { resolveTranslation, type Dictionary } from '@/i18n';
import { formatCurrencyAmount, formatDisplayPrice } from '@/lib/currency';
import type { DemoOrder, Locale } from '@/lib/types';
import { CloudOrderTracking } from './CloudOrderTracking';
import { useStore } from '@/components/StoreProvider';

interface TrackOrderViewProps {
  locale: Locale;
  dict: Dictionary;
}

interface TrackedOrderDisplay {
  orderNumber: string;
  createdAtLabel: string;
  destination: string;
  trackingCode: string;
  activeStepIndex: number; // 0..3
  baseTotalPln: number;
  items: {
    key: string;
    name: string;
    colorName: string;
    colorHex: string;
    quantity: number;
    lineTotalPln: number;
    imageUrl?: string;
  }[];
}

const SAMPLE_CODES = ['TW-2026-1042', 'TW-2026-0988'] as const;

function mapStatusToStepIndex(status: DemoOrder['fulfillmentStatus']): number {
  switch (status) {
    case 'demo_new':
      return 0;
    case 'demo_in_review':
      return 1;
    case 'demo_in_progress':
    case 'demo_ready':
      return 2;
    case 'demo_shipped':
    case 'demo_completed':
      return 3;
    case 'demo_cancelled':
      return 0;
  }
}

export function TrackOrderView(props: TrackOrderViewProps) {
  const { backend } = useStore();
  return backend === 'firebase' ? <CloudOrderTracking {...props} /> : <DemoTrackOrderView {...props} />;
}

function DemoTrackOrderView({ locale, dict }: TrackOrderViewProps) {
  const {
    orders,
    products,
    activeCurrency,
    plnCurrency,
    storeSettings,
  } = useStore();

  const [orderNumberInput, setOrderNumberInput] = useState('');
  const [contactInput, setContactInput] = useState('');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submittedContact, setSubmittedContact] = useState<string>('');

  const showcaseProductA = products[0];
  const showcaseProductB = products[1] ?? products[0];

  const trackedResult = useMemo<TrackedOrderDisplay | 'not_found' | null>(() => {
    if (!submittedCode) return null;
    const normalizedCode = submittedCode.trim().toUpperCase();
    if (!normalizedCode) return null;

    // 1. Check user's real browser session orders first
    const matchedSessionOrder = orders.find(
      (o) => o.orderNumber.trim().toUpperCase() === normalizedCode
    );

    if (matchedSessionOrder) {
      const normalizedContact = submittedContact.trim().toLowerCase();
      if (normalizedContact) {
        const emailMatch = matchedSessionOrder.customer.email
          .trim()
          .toLowerCase()
          .includes(normalizedContact);
        const phoneMatch = matchedSessionOrder.customer.phone
          .replace(/\s+/g, '')
          .toLowerCase()
          .includes(normalizedContact.replace(/\s+/g, ''));
        if (!emailMatch && !phoneMatch) {
          return 'not_found';
        }
      }

      const cityCountry = [
        matchedSessionOrder.customer.fullName,
        matchedSessionOrder.customer.city,
        matchedSessionOrder.customer.country,
      ]
        .filter(Boolean)
        .join(' · ');

      return {
        orderNumber: matchedSessionOrder.orderNumber,
        createdAtLabel: new Date(matchedSessionOrder.createdAt).toLocaleDateString(
          locale
        ),
        destination: cityCountry || matchedSessionOrder.customer.email,
        trackingCode: `PL-${matchedSessionOrder.orderNumber.replace(/[^A-Z0-9]/g, '')}`,
        activeStepIndex: mapStatusToStepIndex(
          matchedSessionOrder.fulfillmentStatus
        ),
        baseTotalPln: matchedSessionOrder.baseTotalPln,
        items: matchedSessionOrder.items.map((item) => ({
          key: `${item.productId}-${item.variantId}`,
          name: item.productName,
          colorName: item.colorName,
          colorHex: item.colorHex,
          quantity: item.quantity,
          lineTotalPln: item.lineTotalPln,
          imageUrl: item.imageUrl,
        })),
      };
    }

    // Only the two explicitly advertised samples may return a showcase result.
    if ((SAMPLE_CODES as readonly string[]).includes(normalizedCode)) {
      const isShippedSample = normalizedCode === 'TW-2026-0988';
      const chosenProduct = isShippedSample ? showcaseProductB : showcaseProductA;
      const chosenVariant = chosenProduct?.variants[0];

      const itemName = chosenProduct
        ? resolveTranslation(chosenProduct.name, locale)
        : 'TAWIOS Signature Bag';
      const itemColor = chosenVariant
        ? resolveTranslation(chosenVariant.colorName, locale)
        : 'Monochrome';
      const itemPrice = chosenProduct?.basePricePln ?? 420;
      const itemImage = chosenVariant?.images[0]?.url;

      return {
        orderNumber: normalizedCode,
        createdAtLabel: isShippedSample ? '18.11.2026' : '24.11.2026',
        destination: isShippedSample
          ? 'Warszawa, Polska'
          : 'Kraków, Polska / International',
        trackingCode: isShippedSample
          ? 'INPOST-642019884120'
          : 'TW-ATELIER-QC-1042',
        activeStepIndex: isShippedSample ? 3 : 2,
        baseTotalPln: itemPrice,
        items: [
          {
            key: chosenProduct?.id ?? 'sample-bag',
            name: itemName,
            colorName: itemColor,
            colorHex: chosenVariant?.colorHex ?? '#111111',
            quantity: 1,
            lineTotalPln: itemPrice,
            imageUrl: itemImage,
          },
        ],
      };
    }

    return 'not_found';
  }, [
    locale,
    orders,
    showcaseProductA,
    showcaseProductB,
    submittedCode,
    submittedContact,
  ]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!orderNumberInput.trim()) return;
    setSubmittedCode(orderNumberInput.trim());
    setSubmittedContact(contactInput.trim());
  }

  function handleQuickSelect(code: string, contact = '') {
    setOrderNumberInput(code);
    setContactInput(contact);
    setSubmittedCode(code);
    setSubmittedContact(contact);
  }

  const showConvertedEstimate =
    !activeCurrency.isBase && activeCurrency.code !== 'PLN';

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        {/* Editorial Heading */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#666666]">
            {dict.trackOrder.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111111] tracking-[-0.02em]">
            {dict.trackOrder.title}
          </h1>
          <p className="text-sm sm:text-base text-[#555555] leading-relaxed">
            {dict.trackOrder.subtitle}
          </p>
        </header>

        {/* Centered Lookup Form Card (Helena Atelier structured form in monochrome TAWIOS aesthetic) */}
        <section
          aria-label={dict.trackOrder.title}
          className="max-w-xl mx-auto rounded-[16px] border border-[#EAEAEA] bg-white p-6 sm:p-8 shadow-[0_12px_32px_rgba(0,0,0,0.03)] space-y-6"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="track-order-number"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] mb-1.5"
              >
                {dict.trackOrder.orderNumberLabel}
              </label>
              <input
                id="track-order-number"
                name="orderNumber"
                type="text"
                required
                value={orderNumberInput}
                onChange={(e) => setOrderNumberInput(e.target.value)}
                placeholder={dict.trackOrder.orderNumberPlaceholder}
                className="w-full h-12 px-4 rounded-[10px] border border-[#DCDCDC] bg-white text-sm text-[#111111] placeholder:text-[#8E8E8E] focus:outline-none focus:border-[#111111] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="track-contact"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] mb-1.5"
              >
                {dict.trackOrder.contactLabel}
              </label>
              <input
                id="track-contact"
                name="contact"
                type="text"
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                placeholder={dict.trackOrder.contactPlaceholder}
                className="w-full h-12 px-4 rounded-[10px] border border-[#DCDCDC] bg-white text-sm text-[#111111] placeholder:text-[#8E8E8E] focus:outline-none focus:border-[#111111] transition-colors"
              />
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-full bg-[#111111] hover:bg-[#333333] text-white text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Search className="w-4 h-4" strokeWidth={1.8} />
              <span>{dict.trackOrder.submitBtn}</span>
            </button>
          </form>

          {/* Session Orders or Sample Quick-Fill Pills */}
          <div className="pt-4 border-t border-[#F0F0F0] space-y-3">
            {orders.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#666666]">
                  {dict.trackOrder.yourOrdersHint}
                </p>
                <div className="flex flex-wrap gap-2">
                  {orders.slice(0, 4).map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() =>
                        handleQuickSelect(ord.orderNumber, ord.customer.email)
                      }
                      className="px-3 py-1.5 rounded-full border border-[#111111] bg-[#FAFAFA] hover:bg-[#111111] hover:text-white text-xs font-semibold tabular-nums transition-colors"
                    >
                      {ord.orderNumber}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#666666]">
                {dict.trackOrder.sampleHint}
              </span>
              {SAMPLE_CODES.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleQuickSelect(code)}
                  className={`px-3 py-1 rounded-full border text-xs font-semibold tabular-nums transition-colors ${
                    submittedCode?.toUpperCase() === code
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#111111] border-[#E0E0E0] hover:border-[#111111]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <p className="text-xs text-[#666666] pt-1 flex flex-wrap items-center gap-1.5">
              <span>{dict.trackOrder.helpText}</span>
              <a
                href={storeSettings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#111111] underline underline-offset-4 hover:text-[#555555]"
              >
                <Instagram className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>{storeSettings.instagramHandle}</span>
              </a>
            </p>
          </div>
        </section>

        {/* Not Found State */}
        {trackedResult === 'not_found' && (
          <div className="max-w-xl mx-auto rounded-[14px] border border-[#EAEAEA] bg-[#FAFAFA] p-6 text-center space-y-2">
            <Package className="w-6 h-6 mx-auto text-[#111111]" strokeWidth={1.6} />
            <h2 className="text-sm font-bold uppercase tracking-[0.1em] text-[#111111]">
              {dict.trackOrder.notFoundTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
              {dict.trackOrder.notFoundBody}
            </p>
          </div>
        )}

        {/* Active Tracking Result Panel */}
        {trackedResult && trackedResult !== 'not_found' && (
          <section
            aria-label={dict.trackOrder.resultTitle}
            className="max-w-3xl mx-auto rounded-[16px] border border-[#EAEAEA] bg-white p-6 sm:p-8 space-y-8"
          >
            {/* Header Summary Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#EAEAEA]">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
                  {dict.trackOrder.resultTitle}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tabular-nums">
                  {trackedResult.orderNumber}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-semibold uppercase tracking-[0.12em]">
                <Truck className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>{dict.trackOrder.statusActiveBadge}</span>
              </span>
            </div>

            {/* Order Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-[12px] bg-[#FAFAFA] border border-[#F0F0F0] p-4 sm:p-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#666666]">
                  {dict.trackOrder.dateLabel}
                </p>
                <p className="text-sm font-semibold text-[#111111] mt-1 tabular-nums">
                  {trackedResult.createdAtLabel}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#666666]">
                  {dict.trackOrder.destinationLabel}
                </p>
                <p className="text-sm font-semibold text-[#111111] mt-1 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#555555] shrink-0" />
                  <span>{trackedResult.destination}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#666666]">
                  {dict.trackOrder.carrierLabel}
                </p>
                <p className="text-xs font-medium text-[#111111] mt-1">
                  {dict.trackOrder.carrierValue}
                </p>
                <p className="text-xs font-bold text-[#111111] tabular-nums mt-0.5">
                  {trackedResult.trackingCode}
                </p>
              </div>
            </div>

            {/* 4-Stage Progress Timeline */}
            <ol className="space-y-4">
              {dict.trackOrder.steps.map((step, index) => {
                const isCompleted = index < trackedResult.activeStepIndex;
                const isCurrent = index === trackedResult.activeStepIndex;
                const isDoneOrCurrent = index <= trackedResult.activeStepIndex;

                return (
                  <li
                    key={step.title}
                    className={`flex items-start gap-4 p-4 rounded-[12px] border transition-colors ${
                      isCurrent
                        ? 'border-[#111111] bg-[#FAFAFA]'
                        : isCompleted
                          ? 'border-[#E5E5E5] bg-white'
                          : 'border-[#F2F2F2] bg-white opacity-60'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                        isDoneOrCurrent
                          ? 'bg-[#111111] text-white'
                          : 'border border-[#D4D4D4] text-[#888888] bg-white'
                      }`}
                    >
                      {isCompleted || (isCurrent && index === 3) ? (
                        <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                      ) : (
                        <span>{index + 1}</span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#111111]">
                        {step.title}
                      </p>
                      <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Personal Pre-Shipment Video Callout */}
            <div className="rounded-[12px] border border-[#E5E5E5] bg-[#FAFAFA] p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0">
                <Video className="w-4 h-4" strokeWidth={1.8} />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#111111]">
                  {dict.trackOrder.videoNoteTitle}
                </p>
                <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
                  {dict.trackOrder.videoNoteBody}
                </p>
              </div>
            </div>

            {/* Ordered Items Breakdown */}
            <div className="space-y-3 pt-2 border-t border-[#EAEAEA]">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#666666]">
                {dict.trackOrder.itemsTitle}
              </h3>
              <div className="divide-y divide-[#F0F0F0]">
                {trackedResult.items.map((item) => (
                  <div
                    key={item.key}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.imageUrl ? (
                        <div className="relative w-12 h-14 rounded-[8px] overflow-hidden bg-[#F5F5F5] shrink-0">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <span
                          className="w-8 h-8 rounded-full border border-[#DCDCDC] shrink-0"
                          style={{ backgroundColor: item.colorHex }}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111111] truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#666666] truncate">
                          {item.colorName} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-[#111111] tabular-nums shrink-0">
                      {formatCurrencyAmount(
                        item.lineTotalPln,
                        plnCurrency,
                        locale
                      )}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#EAEAEA] flex items-center justify-between text-sm font-bold text-[#111111] tabular-nums">
                <span>{dict.trackOrder.totalLabel}</span>
                <div className="text-right">
                  <span>
                    {formatCurrencyAmount(
                      trackedResult.baseTotalPln,
                      plnCurrency,
                      locale
                    )}
                  </span>
                  {showConvertedEstimate && (
                    <p className="text-xs font-normal text-[#666666]">
                      {
                        formatDisplayPrice(
                          trackedResult.baseTotalPln,
                          activeCurrency,
                          locale,
                          dict.currency.approxPrefix
                        ).formatted
                      }
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

