import { notFound, permanentRedirect } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';

// Keep old order links working without a separate inquiry page.
export default async function OrderPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  permanentRedirect(`/${locale}/checkout`);
}
