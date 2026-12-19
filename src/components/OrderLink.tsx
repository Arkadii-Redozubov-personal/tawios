'use client';

import Link from 'next/link';
import { navigationHref } from '@/lib/catalog-navigation';
import type { ComponentProps } from 'react';
import type { Locale, ProductCollection } from '@/lib/types';


type OrderLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & { locale: Locale; collection?: ProductCollection };

export function OrderLink({ locale, collection, onClick, ...props }: OrderLinkProps) {
  return <Link {...props} href={navigationHref(locale, 'create', collection === 'elegant' ? 'evening' : undefined, collection)} onClick={onClick} />;
}
