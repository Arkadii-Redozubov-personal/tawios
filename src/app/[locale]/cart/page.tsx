import { notFound, permanentRedirect } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';

// Keep old bookmarks working; cart contents are managed in the drawer.
export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  permanentRedirect(`/${locale}/shop/everyday`);
}
