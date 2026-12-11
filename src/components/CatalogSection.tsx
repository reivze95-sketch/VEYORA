import React, { useState } from 'react';
import {
  ArrowUpDown,
  RotateCcw,
  SearchX,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import {
  CATEGORY_LABELS_I18N,
  formatMoney,
  UI_TEXT,
} from '../i18n/translations';
import {
  CategoryId,
  CurrencyCode,
  LanguageCode,
  Product,
  SearchFilters,
  SortOption,
} from '../types/shop';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  products: Product[];
  similarItems?: Product[];
  catalogMode?: 'demo' | 'external-api' | 'database';
  total: number;
  loading: boolean;
  filters: SearchFilters;
  availableBrands: { name: string; count: number }[];
  favoriteIds: string[];
  language: LanguageCode;
  currency: CurrencyCode;
  onFiltersChange: (next: SearchFilters) => void;
  onOpenProduct: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

const SORT_LABELS: Record<LanguageCode, Record<SortOption, string>> = {
  ru: {
    relevance: 'По релевантности',
    price_asc: 'Сначала дешёвые',
    price_desc: 'Сначала дорогие',
    rating_desc: 'С высоким рейтингом',
    reviews_desc: 'Больше отзывов',
  },
  en: {
    relevance: 'Most relevant',
    price_asc: 'Price: Low to High',
    price_desc: 'Price: High to Low',
    rating_desc: 'Highest rated',
    reviews_desc: 'Most reviewed',
  },
  uz: {
    relevance: 'Moslik boʻyicha',
    price_asc: 'Avval arzonlari',
    price_desc: 'Avval qimmatlari',
    rating_desc: 'Yuqori reyting',
    reviews_desc: 'Koʻp sharhlar',
  },
};

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  similarItems = [],
  catalogMode = 'demo',
  total,
  loading,
  filters,
  availableBrands,
  favoriteIds,
  language,
  currency,
  onFiltersChange,
  onOpenProduct,
  onToggleFavorite,
  onAddToCart,
}) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const t = UI_TEXT[language];
  const catLabels = CATEGORY_LABELS_I18N[language];
  const sortLabels = SORT_LABELS[language];

  const quickSearches =
    language === 'en'
      ? ['computer', 'laptop', 'smartphone', 'headphones', 'watch', 'sneakers', 'jacket', 'SSD']
      : language === 'uz'
      ? ['kompyuter', 'noutbuk', 'telefon', 'quloqchin', 'soat', 'krossovka', 'kurtka', 'SSD']
      : ['компьютер', 'ноутбук', 'телефон', 'наушники', 'часы', 'кроссовки', 'куртка', 'SSD'];

  const toggleBrand = (brand: string) => {
    const exists = filters.brands.includes(brand);
    const nextBrands = exists
      ? filters.brands.filter((b) => b !== brand)
      : [...filters.brands, brand];
    onFiltersChange({ ...filters, brands: nextBrands });
  };

  const resetAllFilters = () => {
    onFiltersChange({
      query: '',
      category: 'all',
      brands: [],
      minPrice: undefined,
      maxPrice: undefined,
      minRating: undefined,
      inStockOnly: false,
      sort: 'relevance',
    });
  };

  const hasActiveFilters =
    Boolean(filters.query) ||
    filters.category !== 'all' ||
    filters.brands.length > 0 ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.minRating !== undefined ||
    filters.inStockOnly;

  const FilterControls = (
    <div className="space-y-6">
      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold text-zinc-950">
          {language === 'en' ? 'Category' : language === 'uz' ? 'Kategoriya' : 'Категория'}
        </h3>
        <div className="mt-2.5 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onFiltersChange({ ...filters, category: 'all' })}
            className={`rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors cursor-pointer ${
              filters.category === 'all'
                ? 'bg-violet-700 font-medium text-white'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
            }`}
          >
            {catLabels.all}
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onFiltersChange({ ...filters, category: cat.id })}
              className={`rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors cursor-pointer ${
                filters.category === cat.id
                  ? 'bg-violet-700 font-medium text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
              }`}
            >
              {catLabels[cat.id]}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-zinc-200 pt-5">
        <h3 className="text-xs font-semibold text-zinc-950">
          {language === 'en' ? 'Base Price (RUB)' : language === 'uz' ? 'Narx (RUB)' : 'Цена, ₽'}
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder={language === 'en' ? 'Min' : language === 'uz' ? 'Dan' : 'От'}
            value={filters.minPrice ?? ''}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                minPrice: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="h-9 w-full rounded-lg border border-zinc-300 px-2.5 font-mono text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder={language === 'en' ? 'Max' : language === 'uz' ? 'Gacha' : 'До'}
            value={filters.maxPrice ?? ''}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                maxPrice: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="h-9 w-full rounded-lg border border-zinc-300 px-2.5 font-mono text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none tabular-nums"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            { label: `≤ ${formatMoney(20000, currency)}`, min: undefined, max: 20000 },
            { label: `${formatMoney(20000, currency)}–${formatMoney(60000, currency)}`, min: 20000, max: 60000 },
            { label: `≥ ${formatMoney(60000, currency)}`, min: 60000, max: undefined },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  minPrice: preset.min,
                  maxPrice: preset.max,
                })
              }
              className="rounded-md border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brands */}
      {availableBrands.length > 0 && (
        <div className="border-t border-zinc-200 pt-5">
          <h3 className="text-xs font-semibold text-zinc-950">
            {language === 'en' ? 'Brand' : language === 'uz' ? 'Brend' : 'Бренд'}
          </h3>
          <div className="mt-2.5 max-h-52 space-y-1.5 overflow-y-auto pr-1">
            {availableBrands.map((brand) => {
              const checked = filters.brands.includes(brand.name);
              return (
                <label
                  key={brand.name}
                  className="flex cursor-pointer items-center justify-between rounded-md px-1.5 py-1 text-sm text-zinc-700 hover:bg-zinc-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBrand(brand.name)}
                      className="h-4 w-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
                    />
                    <span className={checked ? 'font-medium text-zinc-950' : ''}>
                      {brand.name}
                    </span>
                  </span>
                  <span className="text-xs text-zinc-400 tabular-nums">
                    {brand.count}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Rating */}
      <div className="border-t border-zinc-200 pt-5">
        <h3 className="text-xs font-semibold text-zinc-950">
          {language === 'en' ? 'Rating' : language === 'uz' ? 'Reyting' : 'Рейтинг'}
        </h3>
        <div className="mt-2.5 space-y-1.5">
          {[4.8, 4.5, 4.0].map((ratingVal) => (
            <button
              key={ratingVal}
              type="button"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  minRating:
                    filters.minRating === ratingVal ? undefined : ratingVal,
                })
              }
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors cursor-pointer ${
                filters.minRating === ratingVal
                  ? 'bg-zinc-950 font-medium text-white'
                  : 'text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  filters.minRating === ratingVal
                    ? 'fill-amber-400 text-amber-400'
                    : 'fill-amber-500 text-amber-500'
                }`}
              />
              <span className="tabular-nums">≥ {ratingVal.toFixed(1)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-zinc-200 pt-5">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={filters.inStockOnly}
            onChange={(e) =>
              onFiltersChange({ ...filters, inStockOnly: e.target.checked })
            }
            className="h-4 w-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
          />
          <span>
            {language === 'en'
              ? 'In stock only'
              : language === 'uz'
              ? 'Faqat mavjudlari'
              : 'Только в наличии'}
          </span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{t.resetFilters}</span>
        </button>
      )}
    </div>
  );

  return (
    <section id="catalog-section" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Category Segmented Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-3">
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, category: 'all' })}
          className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer sm:text-sm ${
            filters.category === 'all'
              ? 'bg-violet-700 text-white'
              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
          }`}
        >
          {catLabels.all}
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() =>
              onFiltersChange({ ...filters, category: cat.id as CategoryId })
            }
            className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer sm:text-sm ${
              filters.category === cat.id
                ? 'bg-violet-700 text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
            }`}
          >
            {catLabels[cat.id]}
          </button>
        ))}
      </div>

      {/* Results Header & Sort Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
            {filters.query
              ? `«${filters.query}»`
              : filters.category !== 'all'
              ? catLabels[filters.category]
              : t.navCatalog}
          </h2>
          <p className="mt-0.5 text-sm text-zinc-500 tabular-nums">
            {loading ? t.searching : `${t.foundItems} ${total}`}
            {' · '}
            <span className="text-zinc-400">
              {catalogMode === 'external-api'
                ? 'API'
                : catalogMode === 'database'
                ? 'DB + Demo'
                : 'Demo Catalog'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 lg:hidden cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{t.filters}</span>
          </button>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="hidden h-4 w-4 text-zinc-400 sm:block" />
            <select
              value={filters.sort}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  sort: e.target.value as SortOption,
                })
              }
              aria-label="Sort"
              className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 focus:border-zinc-950 focus:outline-none cursor-pointer"
            >
              {(Object.keys(sortLabels) as SortOption[]).map((key) => (
                <option key={key} value={key}>
                  {sortLabels[key]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Two-Column Layout: Sidebar + Product Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[248px_1fr]">
        <aside className="hidden lg:block">{FilterControls}</aside>

        <div>
          {products.length === 0 && !loading ? (
            <div className="space-y-8">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 px-6 py-14 text-center">
                <SearchX className="h-12 w-12 text-zinc-400 stroke-[1.5]" />
                <h3 className="mt-4 text-lg font-semibold text-zinc-950">
                  {t.noResultsTitle}
                </h3>
                <p className="mt-2 max-w-md text-sm text-zinc-600">
                  {filters.query ? `«${filters.query}» — ` : ''}
                  {t.noResultsDesc}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {quickSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() =>
                        onFiltersChange({
                          ...filters,
                          query: term,
                          category: 'all',
                          brands: [],
                          minPrice: undefined,
                          maxPrice: undefined,
                          minRating: undefined,
                          inStockOnly: false,
                        })
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-950 hover:text-zinc-950 cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-950 px-5 text-sm font-semibold text-white hover:bg-zinc-800 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t.showAllCatalog}</span>
                </button>
              </div>

              {similarItems.length > 0 && (
                <div>
                  <h3 className="mb-4 text-lg font-bold text-zinc-950">
                    {t.similarHeading}
                  </h3>
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {similarItems.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isFavorite={favoriteIds.includes(product.id)}
                        language={language}
                        currency={currency}
                        onOpenProduct={onOpenProduct}
                        onToggleFavorite={onToggleFavorite}
                        onAddToCart={onAddToCart}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorite={favoriteIds.includes(product.id)}
                  language={language}
                  currency={currency}
                  onOpenProduct={onOpenProduct}
                  onToggleFavorite={onToggleFavorite}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <span className="text-base font-bold text-zinc-950">{t.filters}</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{FilterControls}</div>
            <div className="border-t border-zinc-200 p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-11 w-full rounded-lg bg-zinc-950 text-sm font-semibold text-white"
              >
                {t.showAllCatalog} ({total})
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
