import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Info,
  PackageCheck,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { formatMoney } from '../i18n/translations';
import { catalogRepository } from '../services/catalogRepository';
import {
  AuthUser,
  CartItem,
  CurrencyCode,
  LanguageCode,
  Order,
  OrderItemSnapshot,
  Product,
  UserProfile,
} from '../types/shop';
import { ProductVisual } from './ProductVisual';

interface CheckoutViewProps {
  items: CartItem[];
  promoCode: string;
  userProfile: UserProfile;
  authUser: AuthUser | null;
  allProducts?: Product[];
  language: LanguageCode;
  currency: CurrencyCode;
  onBackToCatalog: () => void;
  onOrderComplete: (order: Order) => void;
  onOpenAccount: () => void;
  onOpenProduct: (productId: string) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  promoCode,
  userProfile,
  authUser,
  allProducts = PRODUCTS,
  language,
  currency,
  onBackToCatalog,
  onOrderComplete,
  onOpenAccount,
  onOpenProduct,
}) => {
  const [name, setName] = useState(authUser?.name || userProfile.name);
  const [phone, setPhone] = useState(authUser?.phone || userProfile.phone);
  const [email, setEmail] = useState(authUser?.email || userProfile.email);
  const [city, setCity] = useState(authUser?.city || userProfile.city);
  const [address, setAddress] = useState(authUser?.address || userProfile.address);
  const [comment, setComment] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<
    'courier' | 'pickup' | 'express'
  >('courier');
  const [paymentMethod, setPaymentMethod] = useState<
    'card_demo' | 'sbp_demo' | 'cod_demo'
  >('card_demo');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const detailed = items
    .map((item) => {
      const product = allProducts.find((p) => p.id === item.productId);
      if (!product) return null;
      const color =
        product.colors.find((c) => c.id === item.colorId) || product.colors[0];
      return { item, product, color };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailed.reduce(
    (sum, row) => sum + row.product.price * row.item.quantity,
    0
  );
  const cleanedPromo = promoCode.trim().toUpperCase();
  const discount =
    cleanedPromo === 'VEYORA10' || cleanedPromo === 'ANY10'
      ? Math.round(subtotal * 0.1)
      : 0;
  const afterDiscount = Math.max(0, subtotal - discount);

  const deliveryFee =
    deliveryMethod === 'express'
      ? 690
      : deliveryMethod === 'pickup' || afterDiscount >= 15000
      ? 0
      : 390;

  const total = afterDiscount + deliveryFee;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Укажите имя получателя.');
      return;
    }
    if (phone.trim().length < 6) {
      setError('Укажите контактный телефон.');
      return;
    }
    if (city.trim().length < 2 || address.trim().length < 4) {
      setError('Укажите город и адрес доставки.');
      return;
    }

    setSubmitting(true);
    try {
      const snapshots: OrderItemSnapshot[] = detailed.map(
        ({ item, product, color }) => ({
          productId: product.id,
          title: product.title,
          brand: product.brand,
          price: product.price,
          quantity: item.quantity,
          colorName: color?.name || 'Стандарт',
          size: item.size,
          archetype: product.archetype,
          studioImage: product.studioImage,
          colorHex: color?.hex || '#27272A',
          sellerId: product.sellerId,
        })
      );

      const created = await catalogRepository.submitDemoOrder({
        deliveryMethod,
        paymentMethod,
        customer: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          city: city.trim(),
          address: address.trim(),
          comment: comment.trim(),
        },
        items: snapshots,
        subtotal,
        discount,
        deliveryFee,
        total,
      });

      setConfirmedOrder(created);
      onOrderComplete(created);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide">
                Заказ сохранён в базе сервера и истории браузера
              </div>
              <h1 className="text-2xl font-bold text-zinc-950">
                Заказ {confirmedOrder.orderNumber} оформлен (демо)
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-zinc-600">
            Это демонстрационное оформление заказа: реальная оплата не
            производилась, платёжный шлюз не подключён. Теперь вы можете
            оставить отзыв на купленные товары!
          </p>

          <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-zinc-500">Получатель</span>
              <span className="font-medium text-zinc-950">
                {confirmedOrder.customer.name} · {confirmedOrder.customer.phone}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Адрес</span>
              <span className="font-medium text-zinc-950">
                {confirmedOrder.customer.city}, {confirmedOrder.customer.address}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-200 pt-2 font-bold">
              <span>Итого (демо)</span>
              <span className="font-mono tabular-nums">
                {formatMoney(confirmedOrder.total, currency)}
              </span>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-bold text-zinc-950">
              Товары в заказе (можно сразу оценить):
            </h2>
            <div className="mt-3 space-y-2.5">
              {confirmedOrder.items.map((item) => (
                <div
                  key={`${item.productId}-${item.colorName}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-zinc-950">
                      {item.title}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {item.colorName}
                      {item.size ? ` · ${item.size}` : ''} · {item.quantity} шт.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenProduct(item.productId)}
                    className="rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Оставить отзыв
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenAccount}
              className="h-11 rounded-lg bg-violet-700 px-5 text-sm font-semibold text-white hover:bg-violet-800 cursor-pointer"
            >
              Перейти в личный кабинет
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="h-11 rounded-lg border border-zinc-300 px-5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
            >
              Вернуться в каталог
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (detailed.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <PackageCheck className="mx-auto h-12 w-12 text-zinc-300" />
        <h1 className="mt-4 text-xl font-bold text-zinc-950">
          {language === 'en'
            ? 'No items to checkout'
            : language === 'uz'
            ? 'Rasmiylashtirish uchun mahsulot yoʻq'
            : 'Нет товаров для оформления'}
        </h1>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="mt-6 h-11 rounded-lg bg-zinc-950 px-6 text-sm font-semibold text-white hover:bg-zinc-800 cursor-pointer"
        >
          Открыть каталог
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-950 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Вернуться к покупкам</span>
      </button>

      <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
        Оформление заказа
      </h1>

      <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 sm:text-sm">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <strong>Демонстрационный режим оформления:</strong> реальный
          эквайринг и службы доставки сейчас не подключены. Платёжные данные не
          запрашиваются, деньги не списываются, заказ сохраняется в локальной базе для истории и отзывов.
        </div>
      </div>

      <form
        onSubmit={handleSubmitOrder}
        className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start"
      >
        {/* Left: Customer, Delivery, Payment */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="text-lg font-bold text-zinc-950">
              1. Данные получателя
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Имя и фамилия
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Телефон
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700">
                  Электронная почта
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-zinc-950">
              <Truck className="h-5 w-5" />
              <span>2. Способ и адрес доставки</span>
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: 'courier' as const,
                  title: 'Курьером',
                  sub:
                    afterDiscount >= 15000
                      ? 'Бесплатно · 1–2 дня'
                      : `${formatMoney(390, currency)} · 1–2 дня`,
                },
                {
                  id: 'pickup' as const,
                  title: 'Пункт выдачи',
                  sub: 'Бесплатно · 1–3 дня',
                },
                {
                  id: 'express' as const,
                  title: 'Экспресс',
                  sub: `${formatMoney(690, currency)} · В день заказа`,
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDeliveryMethod(opt.id)}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    deliveryMethod === opt.id
                      ? 'border-violet-700 bg-violet-50/60 ring-1 ring-violet-700'
                      : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <div className="text-sm font-semibold text-zinc-950">
                    {opt.title}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500">{opt.sub}</div>
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Город
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Улица, дом, квартира / ПВЗ
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700">
                  Комментарий курьеру (необязательно)
                </label>
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Код домофона, удобное время..."
                  className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-zinc-950">
              <CreditCard className="h-5 w-5" />
              <span>3. Способ оплаты (демо-симуляция)</span>
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { id: 'card_demo' as const, title: 'Картой онлайн (демо)' },
                { id: 'sbp_demo' as const, title: 'СБП QR-код (демо)' },
                { id: 'cod_demo' as const, title: 'При получении (демо)' },
              ].map((pay) => (
                <button
                  key={pay.id}
                  type="button"
                  onClick={() => setPaymentMethod(pay.id)}
                  className={`rounded-xl border p-3.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                    paymentMethod === pay.id
                      ? 'border-violet-700 bg-violet-50/60 text-zinc-950 ring-1 ring-violet-700'
                      : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {pay.title}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="rounded-2xl border border-zinc-200 bg-white p-6 lg:sticky lg:top-32">
          <h2 className="text-lg font-bold text-zinc-950">Ваш заказ</h2>

          <div className="mt-4 divide-y divide-zinc-100">
            {detailed.map(({ item, product, color }) => (
              <div
                key={`${item.productId}-${item.colorId}-${item.size || ''}`}
                className="flex items-center gap-3 py-3"
              >
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F5F5F7]">
                  <ProductVisual
                    title={product.title}
                    archetype={product.archetype}
                    studioImage={product.studioImage}
                    images={product.images}
                    angle={product.archetype === 'smartphone' ? 'back' : 'front'}
                    colorHex={color?.hex}
                    secondaryHex={color?.secondaryHex}
                    fit="contain"
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-zinc-950">
                    {product.title}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {item.quantity} шт. · {color?.name}
                    {item.size ? ` · ${item.size}` : ''}
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                  {formatMoney(product.price * item.quantity, currency)}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-zinc-200 pt-4 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Товары</span>
              <span className="font-mono tabular-nums">
                {formatMoney(subtotal, currency)}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Промокод ({promoCode})</span>
                <span className="font-mono tabular-nums">
                  −{formatMoney(discount, currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Доставка</span>
              <span className="font-mono tabular-nums">
                {deliveryFee === 0 ? 'Бесплатно' : formatMoney(deliveryFee, currency)}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-200 pt-3 text-lg font-bold text-zinc-950">
              <span>Итого</span>
              <span className="font-mono tabular-nums">
                {formatMoney(total, currency)}
              </span>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 h-12 w-full rounded-lg bg-violet-700 text-sm font-semibold text-white transition-colors hover:bg-violet-800 disabled:bg-zinc-400 cursor-pointer"
          >
            {submitting ? 'Оформление...' : 'Подтвердить тестовый заказ'}
          </button>

          <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>Тестовое оформление без реального списания</span>
          </div>
        </aside>
      </form>
    </div>
  );
};
