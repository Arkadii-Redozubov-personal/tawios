import React from 'react';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { CheckoutView } from '@/components/CheckoutView';

// These pages read searchParams and must never use on-demand static rendering.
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
    description: dict.checkout.demoNoticeBody, noIndex: true,
  });
}

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { locale: raw } = await params;
  const { mode } = await searchParams;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return <CheckoutView locale={locale} dict={dict} initialMode={mode} />;
}

