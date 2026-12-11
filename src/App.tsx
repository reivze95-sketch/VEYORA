import { useCallback, useEffect, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthView } from './components/AuthView';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { CheckoutView } from './components/CheckoutView';
import {
  AccountView,
  FavoritesView,
  HistoryView,
} from './components/CollectionViews';
import { Footer } from './components/Footer';
import { AppView, Header } from './components/Header';
import { HomeHero } from './components/HomeHero';
import { ProductDetailView } from './components/ProductDetailView';
import { SellerDashboardView } from './components/SellerDashboardView';
import { PRODUCTS } from './data/catalog';
import { UI_TEXT } from './i18n/translations';
import { catalogRepository } from './services/catalogRepository';
import {
  AuthUser,
  CartItem,
  CategoryId,
  CurrencyCode,
  LanguageCode,
  Order,
  Product,
  SearchFilters,
  UserProfile,
} from './types/shop';

const LS_KEYS = {
  CART: 'anyshop_cart_v1',
  FAVORITES: 'anyshop_favorites_v1',
  HISTORY: 'anyshop_history_v1',
  ORDERS: 'anyshop_orders_v1',
  PROFILE: 'anyshop_profile_v1',
  PROMO: 'anyshop_promo_v1',
  LANG: 'anyshop_lang_v1',
  CURRENCY: 'anyshop_currency_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  name: 'Иван Петров',
  email: 'ivan.petrov@example.com',
  phone: '+7 (999) 000-11-22',
  city: 'Москва',
  address: 'ул. Тверская, д. 12, кв. 45',
  isDemoProfile: true,
};

const GUEST_USER_STUB: AuthUser = {
  id: 'guest',
  name: 'Гость',
  email: '',
  role: 'buyer',
  createdAt: '',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [authInitialMode, setAuthInitialMode] = useState<
    'login' | 'register' | 'admin'
  >('login');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [fetchedDetailProduct, setFetchedDetailProduct] =
    useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const [language, setLanguage] = useState<LanguageCode>(() =>
    loadJson<LanguageCode>(LS_KEYS.LANG, 'ru')
  );
  const [currency, setCurrency] = useState<CurrencyCode>(() =>
    loadJson<CurrencyCode>(LS_KEYS.CURRENCY, 'RUB')
  );

  // Auth token & user strictly held in React memory (never persisted to localStorage)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [, setAuthToken] = useState<string | null>(null);

  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    category: 'all',
    brands: [],
    minPrice: undefined,
    maxPrice: undefined,
    minRating: undefined,
    inStockOnly: false,
    sort: 'relevance',
  });

  const [allProducts, setAllProducts] = useState<Product[]>(PRODUCTS);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(PRODUCTS);
  const [similarItems, setSimilarItems] = useState<Product[]>([]);
  const [catalogMode, setCatalogMode] = useState<
    'demo' | 'external-api' | 'database'
  >('demo');
  const [catalogTotal, setCatalogTotal] = useState<number>(PRODUCTS.length);
  const [availableBrands, setAvailableBrands] = useState<
    { name: string; count: number }[]
  >([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogRevision, setCatalogRevision] = useState(0);

  const [cart, setCart] = useState<CartItem[]>(() =>
    loadJson<CartItem[]>(LS_KEYS.CART, [])
  );
  const [promoCode, setPromoCode] = useState<string>(() =>
    loadJson<string>(LS_KEYS.PROMO, '')
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJson<string[]>(LS_KEYS.FAVORITES, [])
  );
  const [history, setHistory] = useState<string[]>(() =>
    loadJson<string[]>(LS_KEYS.HISTORY, [])
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadJson<Order[]>(LS_KEYS.ORDERS, [])
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    loadJson<UserProfile>(LS_KEYS.PROFILE, DEFAULT_PROFILE)
  );

  // Persist non-sensitive UI preferences & shopping state locally
  useEffect(() => {
    localStorage.setItem(LS_KEYS.LANG, JSON.stringify(language));
  }, [language]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.CURRENCY, JSON.stringify(currency));
  }, [currency]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.PROMO, JSON.stringify(promoCode));
  }, [promoCode]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.FAVORITES, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.HISTORY, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.PROFILE, JSON.stringify(profile));
  }, [profile]);

  // Keep merged full catalog synced for autocomplete, cart, favorites, history, and PDP
  useEffect(() => {
    let active = true;
    catalogRepository
      .searchProducts({
        query: '',
        category: 'all',
        brands: [],
        inStockOnly: false,
        sort: 'relevance',
      })
      .then((res) => {
        if (!active) return;
        const merged = new Map<string, Product>();
        for (const p of [...res.items, ...PRODUCTS]) {
          merged.set(p.id, p);
        }
        setAllProducts(Array.from(merged.values()));
      });
    return () => {
      active = false;
    };
  }, [catalogRevision]);

  // Query catalog API / repository whenever filters or catalogRevision change
  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);
    catalogRepository.searchProducts(filters).then((res) => {
      if (!active) return;
      setCatalogProducts(res.items);
      setSimilarItems(res.similarItems || []);
      setCatalogMode(res.catalogMode || 'demo');
      setCatalogTotal(res.total);
      setAvailableBrands(res.availableBrands);
      setLoadingCatalog(false);
    });
    return () => {
      active = false;
    };
  }, [filters, catalogRevision]);

  const refreshCatalog = useCallback(() => {
    setCatalogRevision((r) => r + 1);
  }, []);

  const handleAuthSuccess = useCallback(
    async (user: AuthUser, token: string) => {
      catalogRepository.setAuthToken(token);
      setAuthToken(token);
      setAuthUser(user);
      if (user.role !== 'admin') {
        try {
          const serverOrders = await catalogRepository.getMyOrders();
          if (serverOrders.length > 0) {
            setOrders((prev) => {
              const map = new Map<string, Order>();
              for (const o of [...serverOrders, ...prev]) {
                map.set(o.id, o);
              }
              return Array.from(map.values());
            });
          }
        } catch {
          // ignore
        }
      }
      if (user.role === 'admin') {
        setView('admin');
      } else if (user.role === 'seller') {
        setView('seller');
      } else {
        setView('account');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleLogout = useCallback(() => {
    catalogRepository.setAuthToken(null);
    setAuthToken(null);
    setAuthUser(null);
    setView('home');
  }, []);

  const openProduct = useCallback(
    (productId: string) => {
      setSelectedProductId(productId);
      setFetchedDetailProduct(null);
      setView('product');
      setHistory((prev) =>
        [productId, ...prev.filter((id) => id !== productId)].slice(0, 20)
      );
      if (!allProducts.some((p) => p.id === productId)) {
        catalogRepository.getProductById(productId).then((found) => {
          if (found) setFetchedDetailProduct(found);
        });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [allProducts]
  );

  // Global search clears stale category/brand/price/rating filters so any item can be found immediately
  const handleSearchSubmit = useCallback((query: string) => {
    setFilters((prev) => ({
      query,
      category: 'all',
      brands: [],
      minPrice: undefined,
      maxPrice: undefined,
      minRating: undefined,
      inStockOnly: false,
      sort: query ? 'relevance' : prev.sort,
    }));
    setView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectCategory = useCallback((category: CategoryId | 'all') => {
    setFilters((prev) => ({
      ...prev,
      category,
      brands: [],
    }));
    setView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev]
    );
  }, []);

  const addToCart = useCallback(
    (
      product: Product,
      options?: { colorId?: string; size?: string; quantity?: number }
    ) => {
      const colorId = options?.colorId || product.colors[0]?.id || '';
      const size = options?.size ?? product.sizes?.[0];
      const quantity = options?.quantity ?? 1;

      setCart((prev) => {
        const idx = prev.findIndex(
          (i) =>
            i.productId === product.id &&
            i.colorId === colorId &&
            i.size === size
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(
              Math.max(1, product.stockCount),
              next[idx].quantity + quantity
            ),
          };
          return next;
        }
        return [...prev, { productId: product.id, colorId, size, quantity }];
      });
    },
    []
  );

  const handleBuyNow = useCallback(
    (
      product: Product,
      options: { colorId: string; size?: string; quantity: number }
    ) => {
      addToCart(product, options);
      setCartOpen(false);
      setView('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [addToCart]
  );

  const handleUpdateCartQty = useCallback((index: number, delta: number) => {
    setCart((prev) => {
      const item = prev[index];
      if (!item) return prev;
      const nextQty = item.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      const next = [...prev];
      next[index] = { ...item, quantity: nextQty };
      return next;
    });
  }, []);

  const handleRemoveCartItem = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleOrderComplete = useCallback((order: Order) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setPromoCode('');
  }, []);

  const handleResetDemoData = useCallback(() => {
    localStorage.removeItem(LS_KEYS.CART);
    localStorage.removeItem(LS_KEYS.FAVORITES);
    localStorage.removeItem(LS_KEYS.HISTORY);
    localStorage.removeItem(LS_KEYS.ORDERS);
    localStorage.removeItem(LS_KEYS.PROFILE);
    localStorage.removeItem(LS_KEYS.PROMO);
    localStorage.removeItem('anyshop_user_reviews_v1');
    localStorage.removeItem('anyshop_user_questions_v1');
    setCart([]);
    setFavorites([]);
    setHistory([]);
    setOrders([]);
    setPromoCode('');
    setProfile(DEFAULT_PROFILE);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const selectedProduct = selectedProductId
    ? allProducts.find((p) => p.id === selectedProductId) ||
      fetchedDetailProduct ||
      null
    : null;

  useEffect(() => {
    const t = UI_TEXT[language];
    document.documentElement.lang = language;
    if (view === 'product' && selectedProduct) {
      document.title = `${selectedProduct.title} — VEYORA`;
    } else if (view === 'catalog' && filters.query.trim()) {
      document.title = `${filters.query.trim()} — ${t.navCatalog} | VEYORA`;
    } else if (view === 'catalog') {
      document.title = `${t.navCatalog} — VEYORA`;
    } else if (view === 'favorites') {
      document.title = `${t.navFavorites} — VEYORA`;
    } else if (view === 'history') {
      document.title = `${t.navHistory} — VEYORA`;
    } else if (view === 'account') {
      document.title = `${t.navAccount} — VEYORA`;
    } else if (view === 'checkout') {
      document.title = `${t.cartButton} — VEYORA`;
    } else if (view === 'auth') {
      document.title = `${t.signIn} — VEYORA`;
    } else if (view === 'seller') {
      document.title = `${t.navSeller} — VEYORA`;
    } else if (view === 'admin') {
      document.title = `${t.navAdmin} — VEYORA`;
    } else {
      document.title = t.tabTitleHome;
    }
  }, [view, selectedProduct, filters.query, language]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <Header
        currentView={view}
        searchQuery={filters.query}
        cartCount={cartCount}
        favoritesCount={favorites.length}
        historyCount={history.length}
        language={language}
        currency={currency}
        authUser={authUser}
        allProducts={allProducts}
        onLanguageChange={setLanguage}
        onCurrencyChange={setCurrency}
        onSearchSubmit={handleSearchSubmit}
        onNavigate={(nextView) => {
          if (nextView === 'auth') setAuthInitialMode('login');
          setView(nextView);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectCategory={handleSelectCategory}
        onSelectProduct={openProduct}
        onOpenCart={() => setCartOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {view === 'home' && (
          <>
            <HomeHero
              language={language}
              onBrowseCatalog={() => {
                setView('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onQuickSearch={handleSearchSubmit}
              onSelectCategory={handleSelectCategory}
            />
            <CatalogSection
              products={catalogProducts}
              similarItems={similarItems}
              catalogMode={catalogMode}
              total={catalogTotal}
              loading={loadingCatalog}
              filters={filters}
              availableBrands={availableBrands}
              favoriteIds={favorites}
              language={language}
              currency={currency}
              onFiltersChange={setFilters}
              onOpenProduct={openProduct}
              onToggleFavorite={toggleFavorite}
              onAddToCart={(p) => addToCart(p)}
            />
          </>
        )}

        {view === 'catalog' && (
          <CatalogSection
            products={catalogProducts}
            similarItems={similarItems}
            catalogMode={catalogMode}
            total={catalogTotal}
            loading={loadingCatalog}
            filters={filters}
            availableBrands={availableBrands}
            favoriteIds={favorites}
            language={language}
            currency={currency}
            onFiltersChange={setFilters}
            onOpenProduct={openProduct}
            onToggleFavorite={toggleFavorite}
            onAddToCart={(p) => addToCart(p)}
          />
        )}

        {view === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            isFavorite={favorites.includes(selectedProduct.id)}
            orders={orders}
            userProfile={profile}
            authUser={authUser}
            language={language}
            currency={currency}
            onBack={() => setView('catalog')}
            onSelectCategory={handleSelectCategory}
            onToggleFavorite={toggleFavorite}
            onAddToCart={addToCart}
            onBuyNow={handleBuyNow}
          />
        )}

        {view === 'favorites' && (
          <FavoritesView
            favoriteIds={favorites}
            allProducts={allProducts}
            language={language}
            currency={currency}
            onOpenProduct={openProduct}
            onToggleFavorite={toggleFavorite}
            onAddToCart={(p) => addToCart(p)}
            onBackToCatalog={() => setView('catalog')}
          />
        )}

        {view === 'history' && (
          <HistoryView
            historyIds={history}
            favoriteIds={favorites}
            allProducts={allProducts}
            language={language}
            currency={currency}
            onOpenProduct={openProduct}
            onToggleFavorite={toggleFavorite}
            onAddToCart={(p) => addToCart(p)}
            onClearHistory={() => setHistory([])}
            onBackToCatalog={() => setView('catalog')}
          />
        )}

        {view === 'account' && (
          <AccountView
            profile={profile}
            orders={orders}
            authUser={authUser}
            currency={currency}
            onSaveProfile={setProfile}
            onAuthUserUpdated={setAuthUser}
            onOpenProduct={openProduct}
            onBackToCatalog={() => setView('catalog')}
            onResetDemoData={handleResetDemoData}
            onOpenAuth={() => {
              setAuthInitialMode('login');
              setView('auth');
            }}
          />
        )}

        {view === 'checkout' && (
          <CheckoutView
            items={cart}
            promoCode={promoCode}
            userProfile={profile}
            authUser={authUser}
            allProducts={allProducts}
            language={language}
            currency={currency}
            onBackToCatalog={() => setView('catalog')}
            onOrderComplete={handleOrderComplete}
            onOpenAccount={() => setView('account')}
            onOpenProduct={openProduct}
          />
        )}

        {view === 'auth' && (
          <AuthView
            initialMode={authInitialMode}
            onSuccess={handleAuthSuccess}
          />
        )}

        {view === 'seller' && (
          <SellerDashboardView
            user={authUser || GUEST_USER_STUB}
            currency={currency}
            onProductChanged={refreshCatalog}
            onOpenProduct={openProduct}
            onRequestAuth={() => {
              setAuthInitialMode('register');
              setView('auth');
            }}
          />
        )}

        {view === 'admin' && (
          <AdminDashboardView
            user={authUser || GUEST_USER_STUB}
            currency={currency}
            onProductChanged={refreshCatalog}
            onRequestAdminAuth={() => {
              setAuthInitialMode('admin');
              setView('auth');
            }}
          />
        )}
      </main>

      <Footer
        language={language}
        onSelectCategory={handleSelectCategory}
        onNavigate={(nextView) => {
          if (nextView === 'auth') setAuthInitialMode('login');
          setView(nextView);
        }}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        promoCode={promoCode}
        allProducts={allProducts}
        language={language}
        currency={currency}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onApplyPromo={setPromoCode}
        onCheckout={() => {
          setCartOpen(false);
          setView('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenProduct={openProduct}
      />
    </div>
  );
}
