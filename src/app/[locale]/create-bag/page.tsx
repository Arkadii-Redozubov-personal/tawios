import { notFound } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';
import { configuratorCopy } from '@/i18n/configurator-copy';
import { pageMetadata } from '@/lib/seo';
import { isProductCollection } from '@/lib/collections';
import { BAG_TYPES } from '@/lib/configurator';
import { BagConfigurator } from '@/components/BagConfigurator';

// URL-selected models and saved configurations must be rendered per request.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ model?: string; configuration?: string; type?: string; view?: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const copy = configuratorCopy(locale);
  return pageMetadata({ locale, path: '/create-bag', title: `${copy.title} — TAWIOS`, description: copy.intro });
}
export default async function CreateBagPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const query = await searchParams;
  const type = BAG_TYPES.find(type => type === query.type);
  const collection = isProductCollection(query.view) ? query.view : undefined;
  return <BagConfigurator initialCollection={collection} initialType={type} key={`${collection ?? "all"}:${query.configuration ?? query.model ?? type ?? "new"}`} locale={locale} initialModel={query.model} initialSelection={query.configuration?.slice(0, 3000)} />;
}
