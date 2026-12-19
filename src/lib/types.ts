import type { BagConfiguration, ConfiguredBag, ConfiguratorCatalog } from './configurator';
export const LOCALES = ['uk', 'en', 'pl', 'de'] as const;
export type Locale = (typeof LOCALES)[number];

export type LocalizedText = Partial<Record<Locale, string>>;

export type ProductCategory =
  | 'flap-shoulder'
  | 'shoulder'
  | 'sling-belt'
  | 'backpacks'
  | 'crossbody'
  | 'wallets';

export type CarryStyle = 'shoulder' | 'crossbody' | 'hand' | 'back';

export const COLLECTION_IDS = ['everyday', 'elegant', 'trendy'] as const;
export type ProductCollection = typeof COLLECTION_IDS[number];
export type CatalogCollection = ProductCollection | 'sale';
export type CatalogSection = 'backpacks' | 'bags' | 'small-bags' | 'shoulder-bags';

export type BagSilhouetteShape =
  | 'flap'
  | 'sling'
  | 'backpack'
  | 'round'
  | 'crescent'
  | 'wallet';

export interface ProductCharacteristic {
  id: string;
  label: LocalizedText;
  value: LocalizedText;
  editable: boolean;
}

export interface ProductMedia {
  id: string;
  url: string;
  alt: LocalizedText;
  angleLabel?: LocalizedText;
  /** 'studio' = neutral backdrop eligible for catalog cards; 'editorial' = lifestyle/model/detail shown on PDP */
  role?: 'studio' | 'editorial';
  width: number;
  height: number;
}

export interface ProductVariant {
  id: string;
  sku: string;
  colorHex: string;
  colorName: LocalizedText;
  available: boolean;
  madeToOrder?: boolean;
  images: ProductMedia[];
}

export interface SilhouetteSpec {
  bagType: BagSilhouetteShape;
  widthRatio: number;
  heightRatio: number;
  defaultCarry: CarryStyle;
  availableCarries: CarryStyle[];
}

export interface Product {
  id: string;
  slug: string;
  category: ProductCategory;
  accessoryKind?: 'keychain' | 'charm' | 'pouch';
  /** Omitted on older catalogs; an explicit empty array opts out of all collections. */
  collections?: ProductCollection[];
  /** One primary collection. Legacy multi-selection is read only for migration. */
  collection?: ProductCollection;
  catalogSection?: CatalogSection;
  /** basePricePln remains the current, authoritative selling price. */
  previousPricePln?: number;
  previewOnly?: boolean;
  basePricePln: number;
  /** An indicative archive-model price, pending confirmation by the atelier. */
  estimatedPrice?: boolean;
  isDemoPrice: boolean;
  status: 'published' | 'draft';
  featuredOrder?: number;
  name: LocalizedText;
  shortDescription: LocalizedText;
  description: LocalizedText;
  seoTitle?: LocalizedText;
  seoDescription?: LocalizedText;
  silhouetteSpec: SilhouetteSpec;
  characteristics: ProductCharacteristic[];
  variants: ProductVariant[];
}

export type RoundingRule = 'whole' | 'nearest5' | 'exact';

export interface CurrencyConfig {
  code: string;
  name: LocalizedText;
  symbol: string;
  rateFromPln: number;
  rounding: RoundingRule;
  symbolPosition: 'prefix' | 'suffix';
  decimals: number;
  isBase: boolean;
  isSettlement: boolean;
  active: boolean;
}

export interface CartItem {
  configuration?: BagConfiguration;
  productId: string;
  slug: string;
  variantId: string;
  quantity: number;
}

export interface WishlistItem {
  productId: string;
  variantId: string;
  addedAt: string;
}

export interface DemoProfile {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  postalCode: string;
  address: string;
}

export type OrderMode = 'standard' | 'request' | 'online_demo';
export type PaymentMethod = 'card' | 'blik' | 'wallet';

export interface OrderItemSnapshot {
  configuredBag?: ConfiguredBag;
  productId: string;
  slug: string;
  variantId: string;
  sku: string;
  productName: string;
  colorName: string;
  colorHex: string;
  unitPricePln: number;
  quantity: number;
  lineTotalPln: number;
  imageUrl?: string;
}

export interface DemoOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  orderMode: OrderMode;
  paymentMethod?: PaymentMethod;
  paymentMethodDemo?: 'card' | 'blik' | 'wallet';
  locale: Locale;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    country?: string;
    city?: string;
    postalCode?: string;
    address?: string;
    comment?: string;
  };
  items: OrderItemSnapshot[];
  baseTotalPln: number;
  settlementCurrency: 'PLN';
  displayCurrency: string;
  displayTotal: number;
  paymentStatus: 'demo_unpaid' | 'demo_simulated_authorized' | 'unpaid';
  fulfillmentStatus:
    | 'demo_new'
    | 'demo_in_review'
    | 'demo_in_progress'
    | 'demo_ready'
    | 'demo_shipped'
    | 'demo_cancelled'
    | 'demo_completed';
  shipment?: { carrier: string; trackingNumber: string };
  demoMode: boolean;
}

export type StoreBackend = 'demo' | 'firebase';

export interface StoreSnapshot {
  configurator?: ConfiguratorCatalog;
  products: Product[];
  currencies: CurrencyConfig[];
  storeSettings: StoreSettings;
  revision: number;
}

export interface StoreInquiry {
  id: string;
  kind: 'contact' | 'consultation' | 'custom_order' | 'workshop';
  locale: Locale;
  name?: string;
  email?: string;
  contact?: string;
  message?: string;
  model?: string;
  preferredFormat?: 'video' | 'pdf' | 'live';
  createdAt: string;
}

export interface StoreSettings {
  instagramUrl: string;
  instagramHandle: string;
  instagramFeedMode: 'curated_demo' | 'live_api_ready';
}

