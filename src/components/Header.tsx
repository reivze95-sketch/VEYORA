import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  UserCheck,
  X,
} from 'lucide-react';
import { CATEGORIES, PRODUCTS } from '../data/catalog';
import {
  CATEGORY_LABELS_I18N,
  formatMoney,
  UI_TEXT,
} from '../i18n/translations';
import { getSearchSuggestions } from '../services/searchEngine';
import {
  AuthUser,
  CategoryId,
  CurrencyCode,
  LanguageCode,
  Product,
} from '../types/shop';
import { ProductVisual } from './ProductVisual';
import { VeyoraLogo } from './VeyoraLogo';

export type AppView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'favorites'
  | 'history'
  | 'account'
  | 'checkout'
  | 'auth'
  | 'seller'
  | 'admin';

interface HeaderProps {
  currentView: AppView;
  searchQuery: string;
  cartCount: number;
  favoritesCount: number;
  historyCount: number;
  language: LanguageCode;
  currency: CurrencyCode;
  authUser: AuthUser | null;
  allProducts?: Product[];
  onLanguageChange: (lang: LanguageCode) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onSearchSubmit: (query: string) => void;
  onNavigate: (view: AppView) => void;
  onSelectCategory: (category: CategoryId | 'all') => void;
  onSelectProduct: (productId: string) => void;
  onOpenCart: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  searchQuery,
  cartCount,
  favoritesCount,
  historyCount,
  language,
  currency,
  authUser,
  allProducts = PRODUCTS,
  onLanguageChange,
  onCurrencyChange,
  onSearchSubmit,
  onNavigate,
  onSelectCategory,
  onSelectProduct,
  onOpenCart,
  onLogout,
}) => {
  const [inputValue, setInputValue] = useState(searchQuery);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement>(null);

  const t = UI_TEXT[language];
  const catLabels = CATEGORY_LABELS_I18N[language];

  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = getSearchSuggestions(inputValue, 6, allProducts);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    onSearchSubmit(inputValue.trim());
  };

  const handlePickQuery = (q: string) => {
    setInputValue(q);
    setShowSuggestions(false);
    onSearchSubmit(q);
  };

  const handlePickProduct = (product: Product) => {
    setShowSuggestions(false);
    onSelectProduct(product.id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-md">
      {/* Row 1: Strict 3-Zone Top Bar */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8">
        {/* Zone 1: Brand wordmark + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-zinc-100 md:hidden"
            aria-label="Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="whitespace-nowrap shrink-0 cursor-pointer"
          >
            <VeyoraLogo size="md" />
          </button>
        </div>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-zinc-600 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              onSelectCategory('all');
              onNavigate('catalog');
            }}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-zinc-950 cursor-pointer ${
              currentView === 'catalog'
                ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-violet-700'
                : ''
            }`}
          >
            {t.navCatalog}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-zinc-950 cursor-pointer ${
              currentView === 'favorites'
                ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-violet-700'
                : ''
            }`}
          >
            {t.navFavorites}
            {favoritesCount > 0 ? ` (${favoritesCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-zinc-950 cursor-pointer ${
              currentView === 'history'
                ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-violet-700'
                : ''
            }`}
          >
            {t.navHistory}
            {historyCount > 0 ? ` (${historyCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-zinc-950 cursor-pointer ${
              currentView === 'account'
                ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-violet-700'
                : ''
            }`}
          >
            {t.navAccount}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('seller')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-zinc-950 cursor-pointer ${
              currentView === 'seller'
                ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-violet-700'
                : ''
            }`}
          >
            {t.navSeller}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-zinc-950 cursor-pointer ${
              currentView === 'admin'
                ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-violet-700'
                : ''
            }`}
          >
            {t.navAdmin}
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-950 px-4 text-sm font-medium text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{t.cartButton}</span>
            <span className="tabular-nums text-violet-300">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Row 2: Global Search Bar + Language / Currency / Auth Utility Strip */}
      <div className="border-t border-zinc-100 bg-zinc-50/70">
        <div
          ref={searchWrapperRef}
          className="relative mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:gap-4 lg:px-8"
        >
          <form onSubmit={handleSubmit} className="relative flex flex-1 items-center">
            <Search
              className="pointer-events-none absolute left-4 h-5 w-5 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={inputValue}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setInputValue(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchButton}
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white pl-11 pr-28 text-sm text-zinc-950 placeholder:text-zinc-400 transition-colors focus:border-violet-700 focus:outline-none sm:text-base"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue('');
                  onSearchSubmit('');
                }}
                aria-label="Clear"
                className="absolute right-24 inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 inline-flex h-8 items-center justify-center rounded-md bg-violet-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-violet-800 whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              {t.searchButton}
            </button>
          </form>

          {/* Compact Language, Currency & Account Controls */}
          <div className="flex items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-1.5">
              <select
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                aria-label="Language"
                className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800 focus:border-zinc-950 focus:outline-none cursor-pointer"
              >
                <option value="ru">RU</option>
                <option value="en">EN</option>
                <option value="uz">UZ</option>
              </select>
              <select
                value={currency}
                onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
                aria-label="Currency"
                className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800 focus:border-zinc-950 focus:outline-none cursor-pointer"
              >
                <option value="RUB">RUB ₽</option>
                <option value="USD">USD $</option>
                <option value="UZS">UZS so'm</option>
              </select>
            </div>

            {authUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      authUser.role === 'admin'
                        ? 'admin'
                        : authUser.role === 'seller'
                        ? 'seller'
                        : 'account'
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 font-medium text-zinc-900 hover:border-zinc-950 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="max-w-[110px] truncate">{authUser.name}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title={t.signOut}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 font-medium text-zinc-600 hover:text-zinc-950 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.signOut}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex h-9 items-center rounded-lg border border-zinc-300 bg-white px-3.5 font-semibold text-zinc-900 hover:border-zinc-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.signIn}
              </button>
            )}
          </div>

          {/* Autocomplete Suggestions Dropdown */}
          {showSuggestions && (
            <div className="absolute left-4 right-4 top-full z-50 mt-1 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl sm:left-6 sm:right-6 lg:left-8 lg:right-8">
              <div className="grid divide-y divide-zinc-100 md:grid-cols-[260px_1fr] md:divide-x md:divide-y-0">
                {/* Query Hints */}
                <div className="p-4">
                  <div className="mb-2.5 text-xs font-semibold text-zinc-500">
                    {inputValue.trim() ? 'Подсказки по запросу' : 'Популярные запросы'}
                  </div>
                  <div className="flex flex-col gap-1">
                    {(suggestions.queries.length > 0
                      ? suggestions.queries
                      : ['компьютер', 'PC', 'ноутбук', 'телефон', 'наушники']
                    ).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handlePickQuery(q)}
                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Search className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">{q}</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Matching Product Previews */}
                <div className="p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-500">
                      {inputValue.trim() ? 'Подходящие товары' : 'Популярные товары'}
                    </span>
                    {inputValue.trim() && (
                      <button
                        type="button"
                        onClick={() => handlePickQuery(inputValue.trim())}
                        className="text-xs font-medium text-zinc-950 underline underline-offset-4 hover:text-zinc-600 cursor-pointer"
                      >
                        {t.showAllCatalog}
                      </button>
                    )}
                  </div>

                  {suggestions.products.length === 0 ? (
                    <div className="py-6 text-center text-sm text-zinc-500">
                      По запросу «{inputValue}» точных подсказок нет — нажмите Enter, чтобы увидеть похожие товары.
                    </div>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {suggestions.products.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => handlePickProduct(product)}
                          className="flex items-center gap-3 rounded-lg border border-transparent p-2 text-left transition-colors hover:border-zinc-200 hover:bg-zinc-50 cursor-pointer"
                        >
                          <ProductVisual
                            title={product.title}
                            archetype={product.archetype}
                            studioImage={product.studioImage}
                            images={product.images}
                            angle={product.archetype === 'smartphone' ? 'back' : 'front'}
                            colorHex={product.colors[0]?.hex}
                            secondaryHex={product.colors[0]?.secondaryHex}
                            className="h-12 w-14 shrink-0 rounded-md"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium text-zinc-950">
                              {product.title}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                              <span>{product.brand}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-medium text-zinc-900 tabular-nums">
                                {formatMoney(product.price, currency)}
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <VeyoraLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    onNavigate('catalog');
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                >
                  <span>{t.navCatalog}</span>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('favorites');
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                >
                  <span>{t.navFavorites}</span>
                  <span className="text-xs text-zinc-500 tabular-nums">{favoritesCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('history');
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                >
                  <span>{t.navHistory}</span>
                  <span className="text-xs text-zinc-500 tabular-nums">{historyCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('account');
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                >
                  <span>{t.navAccount}</span>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('seller');
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                >
                  <span>{t.navSeller}</span>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('admin');
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                >
                  <span>{t.navAdmin}</span>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </button>
                {!authUser && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('auth');
                      setMobileMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-zinc-950 hover:bg-zinc-100"
                  >
                    <span>{t.signIn}</span>
                    <ChevronRight className="h-4 w-4 text-zinc-400" />
                  </button>
                )}
              </div>

              <div className="mt-6 border-t border-zinc-200 pt-5">
                <div className="mb-2 px-3 text-xs font-semibold text-zinc-500">
                  {t.navCatalog}
                </div>
                <div className="space-y-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.id);
                        onNavigate('catalog');
                        setMobileMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
                    >
                      <span>{catLabels[cat.id]}</span>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
