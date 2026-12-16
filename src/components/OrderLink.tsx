'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import type { Locale } from '@/lib/types';
import { useStore } from './StoreProvider';

type OrderLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & { locale: Locale };

export function OrderLink({ locale, onClick, ...props }: OrderLinkProps) {
  const { cartCount, setCartOpen } = useStore();
  return <Link {...props} href={`/${locale}/checkout`} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (cartCount === 0) {
      event.preventDefault();
      setCartOpen(true);
    }
  }} />;
}
