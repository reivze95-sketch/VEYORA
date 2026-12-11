import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Heart,
  LogIn,
  Package,
  RotateCcw,
  Trash2,
  User,
} from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { formatMoney, UI_TEXT } from '../i18n/translations';
import { catalogRepository } from '../services/catalogRepository';
import {
  AuthUser,
  CurrencyCode,
  LanguageCode,
  Order,
  Product,
  UserProfile,
} from '../types/shop';
import { ProductCard } from './ProductCard';
import { ProductVisual } from './ProductVisual';

interface FavoritesViewProps {
  favoriteIds: string[];
  allProducts?: Product[];
  language: LanguageCode;
  currency: CurrencyCode;
  onOpenProduct: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onBackToCatalog: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favoriteIds,
  allProducts = PRODUCTS,
  language,
  currency,
  onOpenProduct,
  onToggleFavorite,
  onAddToCart,
  onBackToCatalog,
}) => {
  const t = UI_TEXT[language];
  const favProducts = allProducts.filter((p) => favoriteIds.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {t.navFavorites}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 tabular-nums">
            {favProducts.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="h-10 rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
        >
          {t.navCatalog}
        </button>
      </div>

      {favProducts.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 px-6 py-16 text-center">
          <Heart className="h-11 w-11 text-zinc-300 stroke-[1.5]" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-950">
            {language === 'en'
              ? 'No favorite items yet'
              : language === 'uz'
              ? 'Saralangan mahsulotlar roʻyxati boʻsh'
              : 'Список избранного пуст'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-zinc-500">
            Нажмите на значок сердечка на любой карточке товара, чтобы вернуться
            к нему позже.
          </p>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="mt-6 h-10 rounded-lg bg-violet-700 px-5 text-sm font-semibold text-white hover:bg-violet-800 cursor-pointer"
          >
            {t.heroBrowse}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {favProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={true}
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
  );
};

interface HistoryViewProps {
  historyIds: string[];
  favoriteIds: string[];
  allProducts?: Product[];
  language: LanguageCode;
  currency: CurrencyCode;
  onOpenProduct: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onClearHistory: () => void;
  onBackToCatalog: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  historyIds,
  favoriteIds,
  allProducts = PRODUCTS,
  language,
  currency,
  onOpenProduct,
  onToggleFavorite,
  onAddToCart,
  onClearHistory,
  onBackToCatalog,
}) => {
  const t = UI_TEXT[language];
  const viewedProducts = historyIds
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {t.navHistory}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 tabular-nums">
            {viewedProducts.length}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {viewedProducts.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              <span>Очистить</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToCatalog}
            className="h-10 rounded-lg bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 cursor-pointer"
          >
            {t.navCatalog}
          </button>
        </div>
      </div>

      {viewedProducts.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 px-6 py-16 text-center">
          <Clock className="h-11 w-11 text-zinc-300 stroke-[1.5]" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-950">
            Вы ещё не просматривали товары
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-zinc-500">
            Открывайте карточки товаров — они автоматически появятся здесь для
            быстрого возврата.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {viewedProducts.map((product) => (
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
  );
};

interface AccountViewProps {
  profile: UserProfile;
  orders: Order[];
  authUser: AuthUser | null;
  currency: CurrencyCode;
  onSaveProfile: (next: UserProfile) => void;
  onAuthUserUpdated?: (next: AuthUser) => void;
  onOpenProduct: (productId: string) => void;
  onBackToCatalog: () => void;
  onResetDemoData: () => void;
  onOpenAuth: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  profile,
  orders,
  authUser,
  currency,
  onSaveProfile,
  onAuthUserUpdated,
  onOpenProduct,
  onBackToCatalog,
  onResetDemoData,
  onOpenAuth,
}) => {
  const [form, setForm] = useState<UserProfile>(() =>
    authUser
      ? {
          name: authUser.name,
          email: authUser.email,
          phone: authUser.phone || profile.phone,
          city: authUser.city || profile.city,
          address: authUser.address || profile.address,
          isDemoProfile: false,
        }
      : profile
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (authUser) {
      setForm({
        name: authUser.name,
        email: authUser.email,
        phone: authUser.phone || '',
        city: authUser.city || 'Москва',
        address: authUser.address || '',
        isDemoProfile: false,
      });
    } else {
      setForm(profile);
    }
  }, [authUser, profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authUser && authUser.role !== 'admin') {
      try {
        const updated = await catalogRepository.updateProfile({
          name: form.name,
          phone: form.phone,
          city: form.city,
          address: form.address,
        });
        onAuthUserUpdated?.(updated);
      } catch {
        // Fallback to local profile state
      }
    }
    onSaveProfile({ ...form, isDemoProfile: !authUser });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Личный кабинет
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {authUser
              ? `Вы вошли как ${authUser.name} (${authUser.email})`
              : 'Гостевой демо-профиль · Войдите или зарегистрируйтесь для синхронизации с базой'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {!authUser && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-violet-700 px-4 text-xs font-semibold text-white hover:bg-violet-800 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Войти / Регистрация</span>
            </button>
          )}
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-300 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Сбросить локальные данные</span>
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[380px_1fr] lg:items-start">
        {/* Profile Form */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-700 text-white">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-950">
                Профиль и адрес
              </h2>
              <p className="text-xs text-zinc-500">
                Подставляется автоматически при оформлении заказа
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Имя и фамилия
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                disabled={Boolean(authUser)}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none disabled:bg-zinc-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Телефон
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Город
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Адрес доставки
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white transition-colors cursor-pointer ${
                saved ? 'bg-emerald-700' : 'bg-violet-700 hover:bg-violet-800'
              }`}
            >
              {saved ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Сохранено</span>
                </>
              ) : (
                <span>Сохранить профиль</span>
              )}
            </button>
          </form>
        </section>

        {/* Order History */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-zinc-950">
            История заказов ({orders.length})
          </h2>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-zinc-300 stroke-[1.5]" />
              <p className="mt-3 text-base font-semibold text-zinc-950">
                У вас пока нет оформленных заказов
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Оформите тестовый заказ, чтобы увидеть его статус и открыть
                возможность оставлять отзывы на купленные товары.
              </p>
              <button
                type="button"
                onClick={onBackToCatalog}
                className="mt-5 h-10 rounded-lg bg-violet-700 px-5 text-sm font-semibold text-white hover:bg-violet-800 cursor-pointer"
              >
                Перейти в каталог
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                      <span className="font-mono">{order.orderNumber}</span>
                      <span className="text-zinc-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-medium text-emerald-700">
                        {order.status}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                      {new Date(order.createdAt).toLocaleString('ru-RU')} ·{' '}
                      {order.customer.city}, {order.customer.address}
                    </div>
                  </div>
                  <div className="font-mono text-base font-bold text-zinc-950 tabular-nums">
                    {formatMoney(order.total, currency)}
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {order.items.map((item) => (
                    <div
                      key={`${order.id}-${item.productId}-${item.colorName}`}
                      className="flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[#F5F5F7]">
                          <ProductVisual
                            title={item.title}
                            archetype={item.archetype}
                            studioImage={item.studioImage}
                            angle={
                              item.archetype === 'smartphone' ? 'back' : 'front'
                            }
                            colorHex={item.colorHex}
                            fit="contain"
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenProduct(item.productId)}
                            className="truncate text-sm font-semibold text-zinc-950 hover:underline cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <div className="text-xs text-zinc-500">
                            {item.colorName}
                            {item.size ? ` · ${item.size}` : ''} ·{' '}
                            {item.quantity} шт. × {formatMoney(item.price, currency)}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProduct(item.productId)}
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-950 hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Оценить товар
                      </button>
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  );
};
