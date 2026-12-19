import { notFound, redirect } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';

// Legacy individual-order links lead to the bag configurator.
export default async function OrderPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  redirect(`/${locale}/create-bag`);
}
