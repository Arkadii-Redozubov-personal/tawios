'use client';

import { useEffect, useRef, useState, type FormEvent, type HTMLInputTypeAttribute } from 'react';
import { ProductImage as Image } from './ProductImage';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, CreditCard, ShoppingBag } from 'lucide-react';
import { resolveTranslation, type Dictionary } from '@/i18n';
import { CHECKOUT_COPY } from '@/i18n/checkout-copy';
import { buildCheckoutTotals, formatCurrencyAmount } from '@/lib/currency';
import { countryOptions, resolveCountryCode } from '@/lib/countries';
import type { DemoOrder, Locale, PaymentMethod } from '@/lib/types';
import { useFirebaseAuth } from './FirebaseAuthProvider';
import { useStore } from './StoreProvider';
import { CountrySelect } from './CountrySelect';
import { cartLineKey, resolveCartItem } from '@/lib/configurator';
import { configuratorCopy } from '@/i18n/configurator-copy';
import { BagPreview } from './BagPreview';
import { ConfigurationSummary } from './ConfigurationSummary';
import { PaymentBadges } from './PaymentBadges';

function CheckoutField({ id, label, value, onChange, error, type = 'text', autoComplete, maxLength }: {
  id: string; label: string; value: string; onChange: (value: string) => void; error?: string;
  type?: HTMLInputTypeAttribute; autoComplete: string; maxLength: number;
}) {
  return <div>
    <label htmlFor={id} className="block text-sm font-medium mb-2">{label} *</label>
    <input id={id} name={id.replace('co-', '')} type={type} required maxLength={maxLength}
      autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)}
      aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
      className={`w-full px-4 py-3.5 rounded-xl border bg-white text-sm focus:outline-2 focus:outline-offset-2 focus:outline-black ${error ? 'border-red-600' : 'border-[#ddd]'}`} />
    {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-red-700">{error}</p>}
  </div>;
}

export function CheckoutView({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { products, configurator, cart, clearCart, recordDemoOrder, demoProfile, activeCurrency, plnCurrency, isHydrated, setCartOpen } = useStore();
  const auth = useFirebaseAuth();
  const copy = CHECKOUT_COPY[locale];
  const designCopy = configuratorCopy(locale);
  const submissionKey = useRef<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('PL');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<DemoOrder | null>(null);
  const errorSummary = useRef<HTMLDivElement>(null);
  const checkedInitialCart = useRef(false);
  const submissionPayload = useRef<string | null>(null);

  useEffect(() => {
    if (!fullName && demoProfile.fullName) setFullName(demoProfile.fullName);
    if (!email && demoProfile.email) setEmail(demoProfile.email);
    if (!phone && demoProfile.phone) setPhone(demoProfile.phone);
    if (demoProfile.country) setCountry(resolveCountryCode(demoProfile.country) ?? 'PL');
    if (!city && demoProfile.city) setCity(demoProfile.city);
    if (!postalCode && demoProfile.postalCode) setPostalCode(demoProfile.postalCode);
    if (!address && demoProfile.address) setAddress(demoProfile.address);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoProfile]);

  useEffect(() => {
    if (Object.keys(errors).length) errorSummary.current?.focus();
  }, [errors]);

  const resolvedItems = cart.map(item => resolveCartItem(item, products, configurator)).filter((item): item is NonNullable<typeof item> => item !== null);
  const totals = buildCheckoutTotals(resolvedItems, activeCurrency, plnCurrency, locale, dict.currency.approxPrefix);
  const selectedCountry = countryOptions(locale).find((option) => option.code === country);
  const paymentLabels = { card: dict.checkout.paymentCard, blik: dict.checkout.paymentBlik, wallet: dict.checkout.paymentWallet };

  useEffect(() => {
    if (!isHydrated || checkedInitialCart.current) return;
    checkedInitialCart.current = true;
    if (resolvedItems.length === 0) setCartOpen(true);
  }, [isHydrated, resolvedItems.length, setCartOpen]);

  function validateForm() {
    const next: Record<string, string> = {};
    if (resolvedItems.some(row => row.invalidConfiguration) || resolvedItems.length !== cart.length) next.configuration = designCopy.unavailable;
    if (!resolvedItems.length) next.cart = dict.checkout.errors.emptyCart;
    if (fullName.trim().length < 2) next.fullName = dict.checkout.errors.fullName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = dict.checkout.errors.email;
    if (phone.trim().length < 4) next.phone = dict.checkout.errors.phone;
    if (!selectedCountry) next.country = dict.checkout.errors.country;
    if (city.trim().length < 2) next.city = dict.checkout.errors.city;
    if (postalCode.trim().length < 2) next.postalCode = dict.checkout.errors.postalCode;
    if (address.trim().length < 4) next.address = dict.checkout.errors.address;
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const invalid = validateForm();
    if (Object.keys(invalid).length) { setErrors(invalid); return; }
    setErrors({}); setSubmitting(true);
    try {
      const payload = JSON.stringify({
        orderMode: 'standard', paymentMethod, locale,
        displayCurrency: activeCurrency.code, displayRateHint: activeCurrency.rateFromPln,
        customer: { fullName: fullName.trim(), email: email.trim(), phone: phone.trim(),
          country: selectedCountry!.name, city: city.trim(), postalCode: postalCode.trim(),
          address: address.trim(), comment: comment.trim() || undefined },
        items: resolvedItems.map(({ productId, variantId, quantity, configuration, unitPricePln }) => ({ productId, variantId, quantity, configuration, quotedUnitPricePln: unitPricePln })),
      });
      // Retry the same request with the same key; edited details start a new attempt.
      if (submissionPayload.current !== payload) submissionKey.current = null;
      submissionPayload.current = payload;
      submissionKey.current ??= crypto.randomUUID();
      const token = await auth.getToken();
      const response = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submissionKey.current, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: payload,
      });
      const data = await response.json() as { ok: boolean; order?: DemoOrder; error?: string };
      if (data.error === 'PRICE_CHANGED' || data.error === 'INVALID_CONFIGURATION') { setErrors({ form: designCopy.priceChanged }); submissionKey.current = null; return; }
      if (!response.ok || !data.ok || !data.order) throw new Error('Order rejected');
      recordDemoOrder(data.order); clearCart(); setCompletedOrder(data.order);
    } catch { setErrors({ form: dict.checkout.validationHeading }); }
    finally { setSubmitting(false); }
  }

  if (completedOrder) return <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16 space-y-6">
    <CheckCircle2 className="w-9 h-9" />
    <h1 className="font-display text-3xl sm:text-4xl">{dict.checkout.successTitle}</h1>
    <p className="text-sm font-semibold">{dict.checkout.successOrderNumber} {completedOrder.orderNumber}</p>
    <p className="text-sm text-[#555] leading-relaxed">{completedOrder.demoMode ? copy.demoSuccess : copy.success}</p>
    <div className="rounded-2xl border border-[#e5e5e5] bg-[#fafafa] p-5 space-y-5">
      {completedOrder.items.map((item, index) => <div key={index} className="flex items-start gap-3 text-sm">
        {item.configuredBag ? <BagPreview bag={item.configuredBag} label={item.productName} className="w-16 h-20 shrink-0" /> : item.imageUrl && <Image src={item.imageUrl} alt={item.productName} width={64} height={80} className="w-16 h-20 rounded-lg object-cover" />}
        <div className="flex-1"><p className="font-medium">{item.productName} × {item.quantity}</p><p className="mt-1 text-xs text-[#666]">{item.colorName}</p>{item.configuredBag && <ConfigurationSummary bag={item.configuredBag} locale={locale} compact />}</div>
        <span className="font-semibold tabular-nums">{formatCurrencyAmount(item.lineTotalPln, plnCurrency, locale)}</span>
      </div>)}
      <div className="pt-4 border-t border-[#ddd] space-y-3">
        {completedOrder.paymentMethod && <p className="text-sm">{dict.checkout.paymentMethodLabel}: <strong>{paymentLabels[completedOrder.paymentMethod]}</strong></p>}
        <p className="text-sm">{completedOrder.customer.country}, {completedOrder.customer.postalCode} {completedOrder.customer.city}, {completedOrder.customer.address}</p>
        <div className="flex justify-between gap-4 font-semibold"><span>{dict.cart.subtotalPln}</span><span>{formatCurrencyAmount(completedOrder.baseTotalPln, plnCurrency, locale)}</span></div>
      </div>
    </div>
    <div className="flex flex-wrap gap-4">
      <Link href={`/${locale}/account`} className="rounded-full px-6 py-3 bg-black text-white text-sm">{dict.checkout.viewInAdmin}</Link>
      <Link href={`/${locale}/shop`} className="rounded-full px-6 py-3 border border-black text-sm">{dict.checkout.backToShop}</Link>
    </div>
  </div>;

  return <div className="bg-white">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-8">
      <h1 className="font-display text-3xl sm:text-4xl">{dict.checkout.title}</h1>
      <p className="text-sm text-[#666] mt-3 max-w-2xl leading-relaxed">{copy.intro}</p>
    </div>
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <form onSubmit={handleSubmit} noValidate className="order-last lg:order-first lg:col-span-7 min-w-0 space-y-8">
          {Object.keys(errors).length > 0 && <div ref={errorSummary} role="alert" tabIndex={-1} className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm outline-offset-2">
            <p className="flex gap-2 font-medium"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{dict.checkout.validationHeading}</p>
            <ul className="list-disc pl-6 mt-2 space-y-1">{Object.values(errors).map((error, index) => <li key={index}>{error}</li>)}</ul>
          </div>}
          <section aria-labelledby="checkout-contact" className="space-y-5">
            <h2 id="checkout-contact" className="text-xl font-semibold">{copy.contact}</h2>
            <CheckoutField id="co-email" label={dict.checkout.fieldEmail} value={email} onChange={setEmail} error={errors.email} type="email" autoComplete="email" maxLength={180} />
            <CheckoutField id="co-fullname" label={dict.checkout.fieldFullName} value={fullName} onChange={setFullName} error={errors.fullName} autoComplete="name" maxLength={120} />
            <CheckoutField id="co-phone" label={dict.checkout.fieldPhone} value={phone} onChange={setPhone} error={errors.phone} type="tel" autoComplete="tel" maxLength={60} />
          </section>
          <section aria-labelledby="checkout-delivery" className="space-y-5">
            <h2 id="checkout-delivery" className="text-xl font-semibold">{copy.delivery}</h2>
            <CountrySelect locale={locale} label={dict.checkout.fieldCountry} value={country} onChange={setCountry} error={errors.country} />
            <CheckoutField id="co-address" label={dict.checkout.fieldAddress} value={address} onChange={setAddress} error={errors.address} autoComplete="shipping street-address" maxLength={200} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CheckoutField id="co-postal" label={dict.checkout.fieldPostalCode} value={postalCode} onChange={setPostalCode} error={errors.postalCode} autoComplete="shipping postal-code" maxLength={24} />
              <CheckoutField id="co-city" label={dict.checkout.fieldCity} value={city} onChange={setCity} error={errors.city} autoComplete="shipping address-level2" maxLength={80} />
            </div>
          </section>
          <fieldset className="space-y-4">
            <legend className="text-xl font-semibold mb-4">{dict.checkout.paymentMethodLabel}</legend>
            <div className="rounded-xl border border-[#ddd] overflow-hidden divide-y divide-[#ddd]">
              {(['card', 'blik', 'wallet'] as const).map((method) => <label key={method}
                className={`flex items-center gap-3 p-4 cursor-pointer ${paymentMethod === method ? 'bg-[#f5f5f5]' : 'bg-white'}`}>
                <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="h-4 w-4 accent-black shrink-0" />
                <span className="text-sm font-medium flex-1">{paymentLabels[method]}</span>
                {method === 'card' ? <CreditCard className="h-5 w-5 shrink-0" /> : <span aria-hidden="true" className="text-xs font-bold shrink-0">{method === 'blik' ? 'blik' : 'Pay'}</span>}
              </label>)}
            </div>
            <p className="text-xs text-[#666] leading-relaxed">{copy.paymentNote}</p>
          </fieldset>
          <div>
            <label htmlFor="co-comment" className="block text-sm font-medium mb-2">{dict.checkout.fieldComment}</label>
            <textarea id="co-comment" name="comment" rows={3} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)}
              className="w-full px-4 py-3.5 rounded-xl border border-[#ddd] text-sm focus:outline-2 focus:outline-offset-2 focus:outline-black" />
          </div>
          <button type="submit" disabled={submitting} className="w-full px-6 py-4 rounded-xl bg-black hover:bg-[#333] disabled:opacity-50 text-white text-sm font-semibold transition-colors">
            {submitting ? dict.checkout.submitting : copy.submit}
          </button>
        </form>
        <aside className="order-first lg:order-last lg:col-span-5 min-w-0 lg:sticky lg:top-28 rounded-2xl bg-[#fafafa] border border-[#eaeaea] p-5 sm:p-6 space-y-6">
          <h2 className="text-xl font-semibold">{dict.checkout.summaryTitle}</h2>
          {resolvedItems.length === 0 ? <div className="space-y-4 text-sm text-[#666]">
            <p>{dict.cart.emptyTitle}</p><Link href={`/${locale}/shop`} className="inline-block underline underline-offset-4 text-black">{dict.cart.goToShop}</Link>
          </div> : <>
            <div className="space-y-5">
              {resolvedItems.map((row) => {
                const name = resolveTranslation(row.configured?.modelName ?? row.product.name, locale);
                const image = row.variant.images[0];
                return <div key={cartLineKey(row)} className="flex items-start gap-3 text-sm">
                  <div className="relative shrink-0">
                    <div className="w-16 h-20 rounded-xl overflow-hidden bg-white border border-[#e5e5e5] flex items-center justify-center">
                      {row.configured ? <BagPreview bag={row.configured} label={name} className="w-full h-full" /> : image ? <Image src={image.url} alt={resolveTranslation(image.alt, locale) || name} width={64} height={80} className="w-full h-full object-cover" /> : <ShoppingBag className="h-6 w-6 text-[#888]" />}
                    </div>
                    <span className="absolute -right-2 -top-2 min-w-5 h-5 px-1 rounded-full bg-[#666] text-white text-[11px] flex items-center justify-center">{row.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1"><p className="font-medium leading-snug">{name}</p><p className="text-xs text-[#666] mt-1">{resolveTranslation(row.configured?.colors.body?.name ?? row.variant.colorName, locale)}</p>{row.configured && <ConfigurationSummary bag={row.configured} locale={locale} compact />}{row.invalidConfiguration && <Link className="text-xs text-red-700 underline" href={`/${locale}/create-bag`}>{designCopy.edit}</Link>}</div>
                  <span className="font-semibold tabular-nums shrink-0">{formatCurrencyAmount(row.unitPricePln * row.quantity, plnCurrency, locale)}</span>
                </div>;
              })}
            </div>
            <div className="border-t border-[#ddd] pt-5 space-y-4 tabular-nums">
              {totals.isConvertedEstimate && <div className="flex justify-between gap-4 text-xs text-[#666]"><span>{dict.currency.estimatedDisplayLabel}</span><span>{totals.displayFormatted}</span></div>}
              <div className="flex justify-between gap-4 items-center font-semibold"><span>{dict.cart.subtotalPln}</span><span className="text-xl">{totals.settlementFormatted}</span></div>
              <p className="text-xs text-[#666] leading-relaxed">{copy.deliveryNote}</p>
            </div>
            <PaymentBadges compact />
          </>}
        </aside>
      </div>
    </div>
  </div>;
}
