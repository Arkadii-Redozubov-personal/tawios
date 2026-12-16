import { notFound, permanentRedirect } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';

export default async function WorkshopsRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  permanentRedirect(`/${locale}/shop`);
}
