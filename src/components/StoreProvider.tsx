'use client';

import { BagConfigurationSchema, ConfiguratorCatalogSchema, upsertConfiguredCart, cartLineKey, configureBag, defaultConfigurator, type BagConfiguration, type ConfiguratorCatalog } from '@/lib/configurator';
import { migrateProductCatalog } from '@/lib/collections';
import { serializeStoreContent } from '@/lib/store-content';
import { CATALOG_REFERENCE_PHOTOS } from '@/lib/catalog-reference-photos';
import { mergeAccessoryProducts } from '@/lib/accessory-products';
import { mergeInstagramCatalog } from '@/server/data/instagram-catalog';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { useFirebaseAuth } from '@/components/FirebaseAuthProvider';
import { CATALOG_SEED, STORE_SETTINGS_SEED } from '@/server/data/catalog-seed';
import { CURRENCIES_SEED, PLN_CURRENCY } from '@/server/data/currencies-seed';
import type {
  CartItem,
  CurrencyConfig,
  DemoOrder,
  DemoProfile,
  Product,
  ProductCharacteristic,
  ProductVariant,
  StoreSettings,
  StoreSnapshot,
  StoreBackend,
  WishlistItem,
} from '@/lib/types';

const STORAGE_KEY = 'tawios_demo_store_v2';
const LEGACY_STORAGE_KEY = 'tawios_demo_store_v1';

const EMPTY_PROFILE: DemoProfile = {
  fullName: '',
  email: '',
  phone: '',
  country: '',
  city: '',
  postalCode: '',
  address: '',
};

interface PersistedState {
  configurator?: ConfiguratorCatalog;
  instagramCatalogImported?: boolean;
  products?: Product[];
  currencies?: CurrencyConfig[];
  activeCurrencyCode?: string;
  cart?: CartItem[];
  wishlist?: WishlistItem[];
  recentlyViewed?: string[];
  demoProfile?: DemoProfile;
  orders?: DemoOrder[];
  storeSettings?: StoreSettings;
  bannerDismissed?: boolean;
}

interface StoreContextValue {
  configurator: ConfiguratorCatalog;
  updateConfigurator: (value: ConfiguratorCatalog) => void;
  addConfiguredToCart: (configuration: BagConfiguration, replace?: BagConfiguration) => void;
  backend: StoreBackend;
  adminMode: boolean;
  remoteDirty: boolean;
  remoteSaving: boolean;
  remoteError: string;
  accountLoading: boolean;
  accountError: string;
  saveRemoteStore: () => Promise<void>;
  products: Product[];
  currencies: CurrencyConfig[];
  activeCurrencies: CurrencyConfig[];
  activeCurrency: CurrencyConfig;
  plnCurrency: CurrencyConfig;
  cart: CartItem[];
  cartCount: number;
  isCartOpen: boolean;
  wishlist: WishlistItem[];
  wishlistCount: number;
  recentlyViewed: string[];
  demoProfile: DemoProfile;
  orders: DemoOrder[];
  storeSettings: StoreSettings;
  bannerDismissed: boolean;
  isHydrated: boolean;
  setActiveCurrencyCode: (code: string) => void;
  setCartOpen: (open: boolean) => void;
  dismissBanner: () => void;
  addToCart: (productId: string, slug: string, variantId: string, qty?: number) => void;
  updateCartQty: (productId: string, variantId: string, qty: number, configuration?: BagConfiguration) => void;
  removeFromCart: (productId: string, variantId: string, configuration?: BagConfiguration) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string, variantId: string) => boolean;
  isWishlisted: (productId: string, variantId?: string) => boolean;
  removeFromWishlist: (productId: string, variantId: string) => void;
  clearWishlist: () => void;
  trackViewedProduct: (slug: string) => void;
  updateDemoProfile: (patch: Partial<DemoProfile>) => Promise<void>;
  recordDemoOrder: (order: DemoOrder) => void;
  updateOrderStatus: (
    orderId: string,
    status: DemoOrder['fulfillmentStatus']
  ) => void;
  updateProduct: (productId: string, updater: (prev: Product) => Product) => void;
  addCharacteristic: (productId: string, char: ProductCharacteristic) => void;
  updateCharacteristic: (
    productId: string,
    charId: string,
    char: ProductCharacteristic
  ) => void;
  removeCharacteristic: (productId: string, charId: string) => void;
  addProductVariant: (productId: string, variant: ProductVariant) => void;
  removeProductVariant: (productId: string, variantId: string) => void;
  updateProductVariant: (
    productId: string,
    variantId: string,
    updater: (prev: ProductVariant) => ProductVariant
  ) => void;
  upsertCurrency: (currency: CurrencyConfig) => void;
  updateStoreSettings: (patch: Partial<StoreSettings>) => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children, initialSnapshot, backend = 'demo', adminMode = false }: {
  children: React.ReactNode; initialSnapshot?: StoreSnapshot; backend?: StoreBackend; adminMode?: boolean;
}) {
  const auth = useFirebaseAuth();
  const router = useRouter();
  const initial = initialSnapshot ?? { products: CATALOG_SEED, currencies: CURRENCIES_SEED, storeSettings: STORE_SETTINGS_SEED, revision: 0 };
  const previewNames = useRef(new Map(initial.products.filter((product) => product.previewOnly).map((product) => [product.id, product.name])));
  const bundledReferences = useRef(new Map(initial.products.filter((product) => product.previewOnly && CATALOG_REFERENCE_PHOTOS[product.slug]).map((product) => [product.id, product])));
  const previewMode = initial.products.some((p) => p.previewOnly);
  const storageKey = backend === 'demo' && previewMode ? 'tawios_catalog_preview_v1' : STORAGE_KEY;
  const [baseSnapshot, setBaseSnapshot] = useState(initial);
  const [remoteSaving, setRemoteSaving] = useState(false);
  const [remoteError, setRemoteError] = useState('');
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountError, setAccountError] = useState('');
  const { user, getToken } = auth;
  const currentUid = useRef(user?.uid ?? null);
  currentUid.current = user?.uid ?? null;
  const [accountUid, setAccountUid] = useState(user?.uid ?? null);
  const [products, setProducts] = useState<Product[]>(initial.products);
  const [configuratorOverride, updateConfigurator] = useState<ConfiguratorCatalog | undefined>(initialSnapshot?.configurator);
  const configurator = useMemo(() => configuratorOverride ?? defaultConfigurator(products), [configuratorOverride, products]);
  const [currencies, setCurrencies] = useState<CurrencyConfig[]>(initial.currencies);
  const [activeCurrencyCode, setActiveCurrencyCodeState] = useState<string>('PLN');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [demoProfile, setDemoProfile] = useState<DemoProfile>(EMPTY_PROFILE);
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [storeSettings, setStoreSettings] =
    useState<StoreSettings>(initial.storeSettings);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (adminMode) { setIsHydrated(true); return; }
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (backend === 'demo' && Array.isArray(parsed.products) && parsed.products.length > 0) {
          // Refresh bundled non-orderable references after photo/copy edits; preserve customer state.
          const restored = parsed.products.map((product) => migrateProductCatalog(
            product.previewOnly && bundledReferences.current.has(product.id) ? bundledReferences.current.get(product.id)! :
              product.previewOnly && previewNames.current.has(product.id) ? { ...product, name: previewNames.current.get(product.id)! } : product));
          setProducts(mergeAccessoryProducts(parsed.instagramCatalogImported ? restored : mergeInstagramCatalog(restored)));
        }
        if (backend === 'demo' && Array.isArray(parsed.currencies) && parsed.currencies.length > 0) {
          setCurrencies(parsed.currencies);
        }
        if (typeof parsed.activeCurrencyCode === 'string') {
          setActiveCurrencyCodeState(parsed.activeCurrencyCode);
        }
        if (Array.isArray(parsed.cart)) {
          setCart(parsed.cart.filter(item => typeof item.productId === 'string' && typeof item.variantId === 'string' && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 10 && (!item.configuration || BagConfigurationSchema.safeParse(item.configuration).success)));
          if (backend === 'demo' && ConfiguratorCatalogSchema.safeParse(parsed.configurator).success) updateConfigurator(parsed.configurator);
        }
        if (Array.isArray(parsed.wishlist)) {
          setWishlist(parsed.wishlist);
        }
        if (Array.isArray(parsed.recentlyViewed)) {
          setRecentlyViewed(parsed.recentlyViewed.slice(0, 8));
        }
        if (backend === 'demo' && parsed.demoProfile && typeof parsed.demoProfile === 'object') {
          setDemoProfile({ ...EMPTY_PROFILE, ...parsed.demoProfile });
        }
        if (backend === 'demo' && Array.isArray(parsed.orders)) {
          setOrders(parsed.orders);
        }
        if (backend === 'demo' && parsed.storeSettings) {
          setStoreSettings(parsed.storeSettings);
        }
        if (typeof parsed.bannerDismissed === 'boolean') {
          setBannerDismissed(parsed.bannerDismissed);
        }
      } else {
        // Carry over user preferences/bag from v1 while refreshing to updated neutral-studio catalog seed
        const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw) as PersistedState;
          if (typeof legacy.activeCurrencyCode === 'string') {
            setActiveCurrencyCodeState(legacy.activeCurrencyCode);
          }
          if (Array.isArray(legacy.cart)) setCart(legacy.cart);
          if (Array.isArray(legacy.wishlist)) setWishlist(legacy.wishlist);
          if (Array.isArray(legacy.recentlyViewed)) {
            setRecentlyViewed(legacy.recentlyViewed.slice(0, 8));
          }
          if (backend === 'demo' && legacy.demoProfile && typeof legacy.demoProfile === 'object') {
            setDemoProfile({ ...EMPTY_PROFILE, ...legacy.demoProfile });
          }
          if (backend === 'demo' && Array.isArray(legacy.orders)) setOrders(legacy.orders);
        }
      }
    } catch {
      // Ignore corrupted localStorage and fall back to seed data
    } finally {
      setIsHydrated(true);
    }
  }, [backend, adminMode, storageKey]);

  useEffect(() => {
    if (!isHydrated || adminMode) return;
    try {
      const payload: PersistedState = {
        ...(backend === 'demo' ? { products, currencies, demoProfile, orders, storeSettings, configurator: configuratorOverride, instagramCatalogImported: true } : {}),
        activeCurrencyCode,
        cart,
        wishlist,
        recentlyViewed,
        bannerDismissed,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isHydrated,
    storageKey,
    adminMode,
    backend,
    products,
    currencies,
    activeCurrencyCode,
    configuratorOverride,
    cart,
    wishlist,
    recentlyViewed,
    demoProfile,
    orders,
    storeSettings,
    bannerDismissed,
  ]);

  useEffect(() => {
    if (backend !== 'firebase' || adminMode || !initialSnapshot) return;
    setProducts(initialSnapshot.products);
    setCurrencies(initialSnapshot.currencies);
    setStoreSettings(initialSnapshot.storeSettings);
    setBaseSnapshot(initialSnapshot);
    updateConfigurator(initialSnapshot.configurator);
  }, [initialSnapshot, backend, adminMode]);

  const remoteDirty = backend === 'firebase' && adminMode && serializeStoreContent({ products, currencies, storeSettings, configurator: configuratorOverride }) !==
    serializeStoreContent({ products: baseSnapshot.products, currencies: baseSnapshot.currencies, storeSettings: baseSnapshot.storeSettings, configurator: baseSnapshot.configurator });
  useEffect(() => {
    if (!remoteDirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [remoteDirty]);

  const saveRemoteStore = useCallback(async () => {
    if (backend !== 'firebase' || !adminMode) return;
    setRemoteSaving(true);
    setRemoteError('');
    try {
      const token = await auth.getToken();
      if (!token) throw new Error('AUTH_REQUIRED');
      const response = await fetch('/api/v1/admin/store', {
        method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ products: products.map(migrateProductCatalog), currencies, storeSettings, configurator: configuratorOverride, revision: baseSnapshot.revision }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'SAVE_FAILED');
      setProducts(data.store.products);
      setBaseSnapshot(data.store);
      updateConfigurator(data.store.configurator);
      router.refresh();
    } catch (error) { setRemoteError(error instanceof Error ? error.message : 'SAVE_FAILED'); }
    finally { setRemoteSaving(false); }
  }, [backend, adminMode, auth, router, products, currencies, storeSettings, configuratorOverride, baseSnapshot.revision]);

  const activeCurrencies = useMemo(
    () => currencies.filter((c) => c.active),
    [currencies]
  );

  const plnCurrency = useMemo(
    () => currencies.find((c) => c.isBase || c.code === 'PLN') ?? PLN_CURRENCY,
    [currencies]
  );

  const activeCurrency = useMemo(
    () =>
      activeCurrencies.find((c) => c.code === activeCurrencyCode) ?? plnCurrency,
    [activeCurrencies, activeCurrencyCode, plnCurrency]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const wishlistCount = wishlist.length;

  const setActiveCurrencyCode = useCallback((code: string) => {
    setActiveCurrencyCodeState(code.toUpperCase());
  }, []);

  const dismissBanner = useCallback(() => setBannerDismissed(true), []);

  const addToCart = useCallback(
    (productId: string, slug: string, variantId: string, qty = 1) => {
      if (products.find((p) => p.id === productId)?.previewOnly) return;
      const safeQty = Math.min(10, Math.max(1, Math.round(qty)));
      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (i) => i.productId === productId && i.variantId === variantId && !i.configuration
        );
        if (existingIndex >= 0) {
          return prev.map((item, idx) =>
            idx === existingIndex
              ? { ...item, quantity: Math.min(10, item.quantity + safeQty) }
              : item
          );
        }
        return [...prev, { productId, slug, variantId, quantity: safeQty }];
      });
    },
    [products]
  );

  const addConfiguredToCart = useCallback((configuration: BagConfiguration, replace?: BagConfiguration) => {
    configureBag(products, configurator, configuration);
    const product = products.find(p => p.id === configuration.modelId)!;
    const variant = product.variants[0];
    if (!variant) return;
    const next = { productId: product.id, slug: product.slug, variantId: variant.id, quantity: 1, configuration };
    setCart(prev => upsertConfiguredCart(prev, next, replace));
  }, [products, configurator]);

  const updateCartQty = useCallback(
    (productId: string, variantId: string, qty: number, configuration?: BagConfiguration) => {
      if (!Number.isFinite(qty) || qty < 1) return;
      const safeQty = Math.min(10, Math.floor(qty));
      setCart((prev) =>
        prev.map((item) =>
          cartLineKey(item) === cartLineKey({ productId, variantId, configuration })
            ? { ...item, quantity: safeQty }
            : item
        )
      );
    },
    []
  );

  const removeFromCart = useCallback((productId: string, variantId: string, configuration?: BagConfiguration) => {
    setCart((prev) =>
      prev.filter(
        (item) => cartLineKey(item) !== cartLineKey({ productId, variantId, configuration })
      )
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string, variantId: string): boolean => {
      let added = false;
      setWishlist((prev) => {
        const exists = prev.some(
          (item) => item.productId === productId && item.variantId === variantId
        );
        if (exists) {
          added = false;
          return prev.filter(
            (item) => !(item.productId === productId && item.variantId === variantId)
          );
        }
        added = true;
        return [
          { productId, variantId, addedAt: new Date().toISOString() },
          ...prev,
        ];
      });
      return added;
    },
    []
  );

  const isWishlisted = useCallback(
    (productId: string, variantId?: string): boolean => {
      if (variantId) {
        return wishlist.some(
          (item) => item.productId === productId && item.variantId === variantId
        );
      }
      return wishlist.some((item) => item.productId === productId);
    },
    [wishlist]
  );

  const removeFromWishlist = useCallback((productId: string, variantId: string) => {
    setWishlist((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.variantId === variantId)
      )
    );
  }, []);

  const clearWishlist = useCallback(() => setWishlist([]), []);

  const trackViewedProduct = useCallback((slug: string) => {
    if (!slug) return;
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((s) => s !== slug);
      return [slug, ...filtered].slice(0, 8);
    });
  }, []);

  useEffect(() => {
    if (backend !== 'firebase' || adminMode) return;
    setDemoProfile(EMPTY_PROFILE); setOrders([]); setAccountError('');
    setAccountUid(user?.uid ?? null);
    if (!user) { setAccountLoading(false); return; }
    const controller = new AbortController();
    setAccountLoading(true);
    void getToken(user.uid).then(async (token) => {
      const response = await fetch('/api/v1/account', { headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error('ACCOUNT_UNAVAILABLE');
      const data = await response.json();
      if (!controller.signal.aborted) {
        setDemoProfile(data.profile ?? { ...EMPTY_PROFILE, fullName: user.displayName || '', email: user.email || '' });
        setOrders(data.orders);
      }
    }).catch(() => { if (!controller.signal.aborted) setAccountError('ACCOUNT_UNAVAILABLE'); })
      .finally(() => { if (!controller.signal.aborted) setAccountLoading(false); });
    return () => controller.abort();
  }, [backend, adminMode, user, getToken]);

  const updateDemoProfile = useCallback(async (patch: Partial<DemoProfile>) => {
    const profile = { ...demoProfile, ...patch };
    if (backend === 'firebase') {
      const token = await getToken(user?.uid);
      if (!user || !token) throw new Error('AUTH_REQUIRED');
      const response = await fetch('/api/v1/account', { method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(profile) });
      if (!response.ok) throw new Error('SAVE_FAILED');
    }
    if (backend === 'demo' || currentUid.current === user?.uid) setDemoProfile(profile);
  }, [backend, demoProfile, getToken, user]);

  const recordDemoOrder = useCallback((order: DemoOrder) => {
    setOrders((prev) => [order, ...prev]);
  }, []);

  const updateOrderStatus = useCallback(
    (orderId: string, status: DemoOrder['fulfillmentStatus']) => {
      setOrders((prev) =>
        prev.map((ord) =>
          ord.id === orderId ? { ...ord, fulfillmentStatus: status } : ord
        )
      );
    },
    []
  );

  const updateProduct = useCallback(
    (productId: string, updater: (prev: Product) => Product) => {
      setProducts((prev) =>
        prev.map((prod) => (prod.id === productId ? updater(prod) : prod))
      );
    },
    []
  );

  const addCharacteristic = useCallback(
    (productId: string, char: ProductCharacteristic) => {
      updateProduct(productId, (p) => ({
        ...p,
        characteristics: [...p.characteristics, char],
      }));
    },
    [updateProduct]
  );

  const updateCharacteristic = useCallback(
    (productId: string, charId: string, char: ProductCharacteristic) => {
      updateProduct(productId, (p) => ({
        ...p,
        characteristics: p.characteristics.map((c) =>
          c.id === charId ? char : c
        ),
      }));
    },
    [updateProduct]
  );

  const removeCharacteristic = useCallback(
    (productId: string, charId: string) => {
      updateProduct(productId, (p) => ({
        ...p,
        characteristics: p.characteristics.filter((c) => c.id !== charId),
      }));
    },
    [updateProduct]
  );

  const addProductVariant = useCallback(
    (productId: string, variant: ProductVariant) => {
      updateProduct(productId, (p) => ({
        ...p,
        variants: [...p.variants, variant],
      }));
    },
    [updateProduct]
  );

  const removeProductVariant = useCallback((productId: string, variantId: string) => {
    updateProduct(productId, (product) => product.variants.length <= 1 ? product : {
      ...product, variants: product.variants.filter((variant) => variant.id !== variantId),
    });
  }, [updateProduct]);

  const updateProductVariant = useCallback(
    (
      productId: string,
      variantId: string,
      updater: (prev: ProductVariant) => ProductVariant
    ) => {
      updateProduct(productId, (p) => ({
        ...p,
        variants: p.variants.map((v) =>
          v.id === variantId ? updater(v) : v
        ),
      }));
    },
    [updateProduct]
  );

  const upsertCurrency = useCallback((currency: CurrencyConfig) => {
    setCurrencies((prev) => {
      const code = currency.code.toUpperCase();
      const exists = prev.some((c) => c.code === code);
      if (exists) {
        return prev.map((c) => {
          if (c.code !== code) return c;
          // Base PLN stays locked as base & settlement currency
          if (c.isBase) {
            return { ...c, active: true, rateFromPln: 1 };
          }
          return { ...currency, code };
        });
      }
      return [...prev, { ...currency, code }];
    });
  }, []);

  const updateStoreSettings = useCallback((patch: Partial<StoreSettings>) => {
    setStoreSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetDemoData = useCallback(() => {
    setProducts(initial.products);
    updateConfigurator(initialSnapshot?.configurator);
    setCurrencies(CURRENCIES_SEED);
    setActiveCurrencyCodeState('PLN');
    setCart([]);
    setWishlist([]);
    setRecentlyViewed([]);
    setDemoProfile(EMPTY_PROFILE);
    setOrders([]);
    setStoreSettings(STORE_SETTINGS_SEED);
    setBannerDismissed(false);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }, [initial.products, initialSnapshot?.configurator, storageKey]);

  const accountVisible = backend === 'demo' || adminMode || accountUid === (user?.uid ?? null);
  const value = useMemo<StoreContextValue>(
    () => ({
      backend, adminMode, remoteDirty, remoteSaving, remoteError, accountLoading, accountError, saveRemoteStore,
      products,
      configurator, updateConfigurator, addConfiguredToCart,
      currencies,
      activeCurrencies,
      activeCurrency,
      plnCurrency,
      cart,
      cartCount,
      isCartOpen,
      wishlist,
      wishlistCount,
      recentlyViewed,
      demoProfile: accountVisible ? demoProfile : EMPTY_PROFILE,
      orders: accountVisible ? orders : [],
      storeSettings,
      bannerDismissed,
      isHydrated,
      setActiveCurrencyCode,
      setCartOpen,
      dismissBanner,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      removeFromWishlist,
      clearWishlist,
      trackViewedProduct,
      updateDemoProfile,
      recordDemoOrder,
      updateOrderStatus,
      updateProduct,
      addCharacteristic,
      updateCharacteristic,
      removeCharacteristic,
      addProductVariant,
      removeProductVariant,
      updateProductVariant,
      upsertCurrency,
      updateStoreSettings,
      resetDemoData,
    }),
    [
      backend, adminMode, remoteDirty, remoteSaving, remoteError, accountLoading, accountError, saveRemoteStore,
      products,
      configurator, updateConfigurator, addConfiguredToCart,
      currencies,
      activeCurrencies,
      activeCurrency,
      plnCurrency,
      cart,
      cartCount,
      isCartOpen,
      wishlist,
      wishlistCount,
      recentlyViewed,
      accountVisible,
      demoProfile,
      orders,
      storeSettings,
      bannerDismissed,
      isHydrated,
      setActiveCurrencyCode,
      dismissBanner,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      removeFromWishlist,
      clearWishlist,
      trackViewedProduct,
      updateDemoProfile,
      recordDemoOrder,
      updateOrderStatus,
      updateProduct,
      addCharacteristic,
      updateCharacteristic,
      removeCharacteristic,
      addProductVariant,
      removeProductVariant,
      updateProductVariant,
      upsertCurrency,
      updateStoreSettings,
      resetDemoData,
    ]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
