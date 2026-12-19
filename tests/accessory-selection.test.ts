import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { ACCESSORY_PRODUCTS } from '@/lib/accessory-products';
import { CURRENCIES_SEED } from '@/server/data/currencies-seed';
import type { CartItem } from '@/lib/types';
import { ComplementaryProducts } from '@/components/ComplementaryProducts';
const { useStore } = vi.hoisted(() => ({ useStore: vi.fn() }));
vi.mock('@/components/StoreProvider', () => ({ useStore }));
beforeAll(() => vi.stubGlobal('React', React));
afterAll(() => vi.unstubAllGlobals());

type ButtonProps = { children?: React.ReactNode; onClick: () => void; 'aria-pressed': boolean; disabled?: boolean };
function buttons(node: React.ReactNode): React.ReactElement<ButtonProps>[] {
  return React.Children.toArray(node).flatMap(child => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return [];
    return child.type === 'button' ? [child as React.ReactElement<ButtonProps>] : buttons(child.props.children);
  });
}
function renderButton() { return buttons(ComplementaryProducts({ locale: 'pl' }))[0]!; }

describe('Accessory selection in the configurator', () => {
  it('allows adding, removing and adding the same accessory again without opening the cart', () => {
    const product = ACCESSORY_PRODUCTS[0]!;
    const variant = product.variants[0]!;
    const store = { products: ACCESSORY_PRODUCTS, cart: [] as CartItem[], activeCurrency: CURRENCIES_SEED.find(c => c.code === 'PLN')!, addToCart: vi.fn(), removeFromCart: vi.fn() };
    useStore.mockReturnValue(store);
    expect(renderButton().props.children).toBe('Dodaj');
    renderButton().props.onClick();
    expect(store.addToCart).toHaveBeenCalledWith(product.id, product.slug, variant.id);
    store.cart = [{ productId: product.id, slug: product.slug, variantId: variant.id, quantity: 2 }];
    expect(renderButton().props.children).toBe('Usuń');
    expect(renderButton().props['aria-pressed']).toBe(true);
    expect(renderButton().props.disabled).not.toBe(true);
    renderButton().props.onClick();
    expect(store.removeFromCart).toHaveBeenCalledWith(product.id, variant.id);
    store.cart = [];
    expect(renderButton().props.children).toBe('Dodaj');
    renderButton().props.onClick();
    expect(store.addToCart).toHaveBeenCalledTimes(2);
  });
});
