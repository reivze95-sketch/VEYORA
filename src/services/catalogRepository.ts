import {
  INITIAL_DEMO_QUESTIONS,
  INITIAL_DEMO_REVIEWS,
  PRODUCTS,
} from '../data/catalog';
import {
  AuthUser,
  Order,
  Product,
  ProductGalleryImage,
  ProductQuestion,
  Review,
  SearchFilters,
  SearchResponse,
} from '../types/shop';
import { searchCatalog } from './searchEngine';

const STORAGE_KEYS = {
  USER_REVIEWS: 'anyshop_user_reviews_v1',
  USER_QUESTIONS: 'anyshop_user_questions_v1',
};

function readLocalReviews(): Review[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_REVIEWS);
    return raw ? (JSON.parse(raw) as Review[]) : [];
  } catch {
    return [];
  }
}

function saveLocalReview(review: Review) {
  try {
    const existing = readLocalReviews();
    localStorage.setItem(
      STORAGE_KEYS.USER_REVIEWS,
      JSON.stringify([review, ...existing])
    );
  } catch {
    // ignore storage quota errors
  }
}

function readLocalQuestions(): ProductQuestion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_QUESTIONS);
    return raw ? (JSON.parse(raw) as ProductQuestion[]) : [];
  } catch {
    return [];
  }
}

function saveLocalQuestion(question: ProductQuestion) {
  try {
    const existing = readLocalQuestions();
    localStorage.setItem(
      STORAGE_KEYS.USER_QUESTIONS,
      JSON.stringify([question, ...existing])
    );
  } catch {
    // ignore storage quota errors
  }
}

export class HybridCatalogRepository {
  private authToken: string | null = null;

  setAuthToken(token: string | null) {
    this.authToken = token;
  }

  private authHeaders(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.authToken) {
      h.Authorization = `Bearer ${this.authToken}`;
    }
    return h;
  }

  async searchProducts(filters: SearchFilters): Promise<SearchResponse> {
    try {
      const params = new URLSearchParams();
      if (filters.query) params.set('q', filters.query);
      if (filters.category && filters.category !== 'all')
        params.set('category', filters.category);
      if (filters.brands.length > 0)
        params.set('brands', filters.brands.join(','));
      if (filters.minPrice !== undefined)
        params.set('minPrice', String(filters.minPrice));
      if (filters.maxPrice !== undefined)
        params.set('maxPrice', String(filters.maxPrice));
      if (filters.minRating !== undefined)
        params.set('minRating', String(filters.minRating));
      if (filters.inStockOnly) params.set('inStock', 'true');
      params.set('sort', filters.sort);

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) throw new Error('API request failed');
      return (await res.json()) as SearchResponse;
    } catch {
      return searchCatalog(filters, 'local-fallback', PRODUCTS, 'demo');
    }
  }

  async getProductById(id: string): Promise<Product | null> {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Not found');
      const data = (await res.json()) as { product: Product };
      return data.product;
    } catch {
      return PRODUCTS.find((p) => p.id === id) ?? null;
    }
  }

  async getReviews(productId: string): Promise<Review[]> {
    const localUserReviews = readLocalReviews().filter(
      (r) => r.productId === productId
    );
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productId)}/reviews`
      );
      if (!res.ok) throw new Error('Failed');
      const data = (await res.json()) as { reviews: Review[] };
      const mergedMap = new Map<string, Review>();
      for (const r of [...localUserReviews, ...data.reviews]) {
        mergedMap.set(r.id, r);
      }
      return Array.from(mergedMap.values());
    } catch {
      const demo = INITIAL_DEMO_REVIEWS.filter(
        (r) => r.productId === productId
      );
      return [...localUserReviews, ...demo];
    }
  }

  async submitReview(
    productId: string,
    payload: {
      author: string;
      rating: number;
      pros: string;
      cons: string;
      comment: string;
    }
  ): Promise<Review> {
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productId)}/reviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) throw new Error('Failed to post review');
      const data = (await res.json()) as { review: Review };
      saveLocalReview(data.review);
      return data.review;
    } catch {
      const fallbackReview: Review = {
        id: `user-rev-${Date.now()}`,
        productId,
        author: payload.author.trim(),
        rating: payload.rating,
        createdAt: new Date().toISOString().slice(0, 10),
        pros: payload.pros.trim() || 'Не указаны',
        cons: payload.cons.trim() || 'Не указаны',
        comment: payload.comment.trim(),
        helpfulCount: 0,
        isDemo: false,
        verifiedPurchase: true,
      };
      saveLocalReview(fallbackReview);
      return fallbackReview;
    }
  }

  async getQuestions(productId: string): Promise<ProductQuestion[]> {
    const localUserQuestions = readLocalQuestions().filter(
      (q) => q.productId === productId
    );
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}`);
      if (!res.ok) throw new Error('Failed');
      const data = (await res.json()) as { questions: ProductQuestion[] };
      const mergedMap = new Map<string, ProductQuestion>();
      for (const q of [...localUserQuestions, ...data.questions]) {
        mergedMap.set(q.id, q);
      }
      return Array.from(mergedMap.values());
    } catch {
      const demo = INITIAL_DEMO_QUESTIONS.filter(
        (q) => q.productId === productId
      );
      return [...localUserQuestions, ...demo];
    }
  }

  async submitQuestion(
    productId: string,
    payload: { author: string; question: string }
  ): Promise<ProductQuestion> {
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productId)}/questions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) throw new Error('Failed');
      const data = (await res.json()) as { question: ProductQuestion };
      saveLocalQuestion(data.question);
      return data.question;
    } catch {
      const fallbackQuestion: ProductQuestion = {
        id: `user-q-${Date.now()}`,
        productId,
        author: payload.author.trim(),
        question: payload.question.trim(),
        answer:
          'Вопрос сохранён локально. После подключения реальной базы данных ответ появится от продавца.',
        createdAt: new Date().toISOString().slice(0, 10),
        isDemo: false,
      };
      saveLocalQuestion(fallbackQuestion);
      return fallbackQuestion;
    }
  }

  async submitDemoOrder(
    order: Omit<
      Order,
      'id' | 'orderNumber' | 'createdAt' | 'status' | 'isDemoOrder'
    >
  ): Promise<Order> {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify(order),
      });
      if (!res.ok) throw new Error('Failed');
      return (await res.json()) as Order;
    } catch {
      return {
        ...order,
        id: `ord-${Date.now()}`,
        orderNumber: `ANY-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: new Date().toISOString(),
        status: 'Тестовый заказ оформлен (демо)',
        isDemoOrder: true,
      };
    }
  }

  // --- Auth & Account ---
  async register(payload: {
    name: string;
    email: string;
    password: string;
    role: 'buyer' | 'seller';
    shopName?: string;
    phone?: string;
    city?: string;
    address?: string;
  }): Promise<{ token: string; user: AuthUser }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка регистрации');
    this.setAuthToken(data.token);
    return data;
  }

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: AuthUser }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка входа');
    this.setAuthToken(data.token);
    return data;
  }

  async getAdminStatus(): Promise<{ claimed: boolean; mode: string }> {
    const res = await fetch('/api/auth/admin-status');
    return res.json();
  }

  async claimAdmin(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ token: string; user: AuthUser }> {
    const res = await fetch('/api/auth/claim-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Не удалось настроить администратора');
    this.setAuthToken(data.token);
    return data;
  }

  async adminLogin(password: string): Promise<{ token: string; user: AuthUser }> {
    const res = await fetch('/api/auth/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Неверный пароль администратора');
    this.setAuthToken(data.token);
    return data;
  }

  async getMyOrders(): Promise<Order[]> {
    const res = await fetch('/api/orders/my', {
      headers: this.authHeaders(),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { orders?: Order[] };
    return data.orders || [];
  }

  async updateProfile(payload: {
    name?: string;
    phone?: string;
    city?: string;
    address?: string;
    shopName?: string;
  }): Promise<AuthUser> {
    const res = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: this.authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка обновления профиля');
    return data.user;
  }

  // --- Seller Products & Multi-Photo Management ---
  async getSellerProducts(): Promise<Product[]> {
    const res = await fetch('/api/seller/products', {
      headers: this.authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка загрузки товаров');
    return data.products;
  }

  async createSellerProduct(payload: {
    title: string;
    brand: string;
    category: string;
    price: number;
    oldPrice?: number;
    stockCount: number;
    shortDescription: string;
    description: string;
    keywords: string;
    images: ProductGalleryImage[];
  }): Promise<Product> {
    const res = await fetch('/api/seller/products', {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка создания товара');
    return data.product;
  }

  async updateSellerProduct(
    id: string,
    payload: Partial<Product>
  ): Promise<Product> {
    const res = await fetch(`/api/seller/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка обновления товара');
    return data.product;
  }

  async deleteSellerProduct(id: string): Promise<void> {
    const res = await fetch(`/api/seller/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.authHeaders(),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Ошибка удаления товара');
    }
  }

  // --- Admin Panel ---
  async getAdminOverview(): Promise<{
    stats: {
      totalProducts: number;
      sellerProducts: number;
      totalUsers: number;
      totalOrders: number;
      totalReviews: number;
      catalogMode: string;
      externalCatalogUrlConfigured: boolean;
      externalDatabaseConfigured: boolean;
    };
    products: Product[];
    orders: Order[];
    users: AuthUser[];
  }> {
    const res = await fetch('/api/admin/overview', {
      headers: this.authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка загрузки админ-панели');
    return data;
  }

  async adminUpdateProduct(
    id: string,
    payload: { moderationStatus?: 'approved' | 'hidden'; inStock?: boolean }
  ): Promise<Product> {
    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка обновления товара');
    return data.product;
  }

  async adminUpdateOrder(id: string, status: string): Promise<Order> {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.authHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка обновления заказа');
    return data.order;
  }
}

export const catalogRepository = new HybridCatalogRepository();

export function formatPrice(value: number): string {
  return new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
}
