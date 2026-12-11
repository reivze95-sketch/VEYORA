export type ProductAngleType = 'front' | 'back' | 'side' | 'closeup' | 'extra';

export type LanguageCode = 'ru' | 'en' | 'uz';
export type CurrencyCode = 'RUB' | 'USD' | 'UZS';
export type UserRole = 'buyer' | 'seller' | 'admin';

export type VisualArchetype =
  | 'smartphone'
  | 'laptop'
  | 'desktop'
  | 'component'
  | 'tablet'
  | 'camera'
  | 'monitor'
  | 'keyboard'
  | 'headphones'
  | 'earbuds'
  | 'speaker'
  | 'watch'
  | 'smartwatch'
  | 'sneakers'
  | 'boots'
  | 'jacket'
  | 'hoodie'
  | 'coat'
  | 'tshirt'
  | 'chair'
  | 'espresso'
  | 'backpack'
  | 'luggage'
  | 'lamp';

export interface ProductGalleryImage {
  id: string;
  url: string;
  angle: ProductAngleType;
  label: string;
  caption?: string;
  isPrimary: boolean;
  zoomScale?: number;
  zoomOrigin?: string;
  source?: 'studio' | 'seller-upload' | 'external-api';
}

export interface ProductAngle {
  id: ProductAngleType;
  label: string;
  caption: string;
}

export interface ProductColorVariant {
  id: string;
  name: string;
  hex: string;
  secondaryHex?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  brand: string;
  category: CategoryId;
  categoryLabel: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  shortDescription: string;
  description: string;
  keywords: string[];
  archetype: VisualArchetype;
  studioImage?: string;
  images?: ProductGalleryImage[];
  colors: ProductColorVariant[];
  sizes?: string[];
  specs: ProductSpec[];
  angles: ProductAngle[];
  featured?: boolean;
  sellerId?: string;
  sellerName?: string;
  moderationStatus?: 'approved' | 'hidden';
  isDemoData: boolean;
}

export type CategoryId =
  | 'electronics'
  | 'computers'
  | 'audio'
  | 'watches'
  | 'shoes'
  | 'clothing'
  | 'home'
  | 'accessories';

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  description: string;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  createdAt: string;
  pros: string;
  cons: string;
  comment: string;
  helpfulCount: number;
  isDemo: boolean;
  verifiedPurchase: boolean;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  author: string;
  question: string;
  answer: string;
  createdAt: string;
  isDemo: boolean;
}

export interface CartItem {
  productId: string;
  colorId: string;
  size?: string;
  quantity: number;
}

export interface OrderItemSnapshot {
  productId: string;
  title: string;
  brand: string;
  price: number;
  quantity: number;
  colorName: string;
  size?: string;
  archetype: VisualArchetype;
  studioImage?: string;
  colorHex: string;
  sellerId?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  createdAt: string;
  status: string;
  deliveryMethod: 'courier' | 'pickup' | 'express';
  paymentMethod: 'card_demo' | 'sbp_demo' | 'cod_demo';
  customer: {
    name: string;
    phone: string;
    email: string;
    city: string;
    address: string;
    comment?: string;
  };
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  isDemoOrder: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  isDemoProfile: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  shopName?: string;
  phone?: string;
  city?: string;
  address?: string;
  createdAt: string;
}

export type SortOption =
  | 'relevance'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'reviews_desc';

export interface SearchFilters {
  query: string;
  category: CategoryId | 'all';
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly: boolean;
  sort: SortOption;
}

export interface SearchResponse {
  items: Product[];
  similarItems: Product[];
  total: number;
  availableBrands: { name: string; count: number }[];
  priceBounds: { min: number; max: number };
  source: 'api' | 'local-fallback';
  catalogMode: 'demo' | 'external-api' | 'database';
}
