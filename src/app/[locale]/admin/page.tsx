import React from 'react';
import type { Metadata } from 'next';
import { DEFAULT_LOCALE, isValidLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { AdminWorkspace } from '@/components/AdminWorkspace';

// These pages read searchParams and must never use on-demand static rendering.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin — TAWIOS',
  robots: { index: false, follow: false },
};

export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string; product?: string }>;
}) {
  const { locale: raw } = await params;
  const { tab, product } = await searchParams;
  const locale = isValidLocale(raw) ? raw : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return (
    <AdminWorkspace
      locale={locale}
      dict={dict}
      initialTab={tab}
      initialProductId={product}
    />
  );
}

