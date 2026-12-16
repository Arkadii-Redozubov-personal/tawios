import React from 'react';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { CheckoutView } from '@/components/CheckoutView';
import { CHECKOUT_COPY } from '@/i18n/checkout-copy';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) return {};
  const locale = raw;
  const dict = getDictionary(locale);
  return pageMetadata({
    locale, path: '/checkout',
    title: `${dict.checkout.title} — TAWIOS`,
    description: CHECKOUT_COPY[locale].intro, noIndex: true,
  });
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return <CheckoutView locale={locale} dict={dict} />;
}

