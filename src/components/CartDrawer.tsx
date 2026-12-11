import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { formatMoney, UI_TEXT } from '../i18n/translations';
import { CartItem, CurrencyCode, LanguageCode, Product } from '../types/shop';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  promoCode: string;
  allProducts?: Product[];
  language: LanguageCode;
  currency: CurrencyCode;
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onApplyPromo: (code: string) => void;
  onCheckout: () => void;
  onOpenProduct: (productId: string) => void;
}

const FREE_DELIVERY_THRESHOLD = 15000;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  promoCode,
  allProducts = PRODUCTS,
  language,
  currency,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyPromo,
  onCheckout,
  onOpenProduct,
}) => {
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoMsg, setPromoMsg] = useState('');
  const t = UI_TEXT[language];

  if (!open) return null;

  const detailed = items
    .map((item, idx) => {
      const product = allProducts.find((p) => p.id === item.productId);
      if (!product) return null;
      const color =
        product.colors.find((c) => c.id === item.colorId) || product.colors[0];
      return { item, idx, product, color };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailed.reduce(
    (sum, row) => sum + row.product.price * row.item.quantity,
    0
  );

  const cleanedPromo = promoCode.trim().toUpperCase();
  const isPromoValid = cleanedPromo === 'VEYORA10' || cleanedPromo === 'ANY10';
  const discount = isPromoValid ? Math.round(subtotal * 0.1) : 0;
  const totalAfterDiscount = Math.max(0, subtotal - discount);
  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - totalAfterDiscount
  );
  const progressPct = Math.min(
    100,
    Math.round((totalAfterDiscount / FREE_DELIVERY_THRESHOLD) * 100)
  );

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      onApplyPromo('');
      setPromoMsg('');
      return;
    }
    if (cleaned === 'VEYORA10' || cleaned === 'ANY10') {
      onApplyPromo(cleaned);
      setPromoMsg(`Промокод ${cleaned} применён (демо-скидка 10%).`);
    } else {
      setPromoMsg('Доступный демо-промокод: VEYORA10');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-zinc-950" />
            <h2 className="text-lg font-bold text-zinc-950">{t.cartButton}</h2>
            <span className="text-sm text-zinc-500 tabular-nums">
              ({detailed.reduce((s, r) => s + r.item.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {detailed.length > 0 && (
          <div className="border-b border-zinc-100 bg-zinc-50 px-6 py-3">
            <div className="flex items-center justify-between text-xs text-zinc-700">
              {remainingForFreeDelivery === 0 ? (
                <span className="font-medium text-emerald-700">
                  {language === 'en'
                    ? 'Free courier delivery unlocked'
                    : language === 'uz'
                    ? 'Bepul kuryer yetkazib berish faollashdi'
                    : 'Бесплатная курьерская доставка активирована'}
                </span>
              ) : (
                <span>
                  {language === 'en'
                    ? 'Until free delivery: '
                    : language === 'uz'
                    ? 'Bepul yetkazib berishgacha: '
                    : 'До бесплатной доставки: '}
                  <strong className="font-mono tabular-nums">
                    {formatMoney(remainingForFreeDelivery, currency)}
                  </strong>
                </span>
              )}
              <span className="font-mono tabular-nums text-zinc-500">
                {progressPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full bg-violet-700 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailed.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-12 w-12 text-zinc-300 stroke-[1.5]" />
              <p className="mt-4 text-base font-semibold text-zinc-950">
                {language === 'en'
                  ? 'Your cart is empty'
                  : language === 'uz'
                  ? 'Savatingiz boʻsh'
                  : 'Корзина пока пуста'}
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-zinc-500">
                {language === 'en'
                  ? 'Search or browse catalog products to add items.'
                  : language === 'uz'
                  ? 'Qidiruvdan foydalaning yoki katalogdan mahsulot tanlang.'
                  : 'Воспользуйтесь поиском или выберите товары в каталоге.'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-lg bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 cursor-pointer"
              >
                {t.heroBrowse}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-200">
              {detailed.map(({ item, idx, product, color }) => (
                <div
                  key={`${item.productId}-${item.colorId}-${item.size || ''}`}
                  className="flex gap-4 py-4 first:pt-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProduct(product.id);
                    }}
                    className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-[#F5F5F7] cursor-pointer"
                  >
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
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProduct(product.id);
                        }}
                        className="line-clamp-2 text-left text-sm font-semibold text-zinc-950 hover:underline cursor-pointer"
                      >
                        {product.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        aria-label="Remove"
                        className="text-zinc-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-1 text-xs text-zinc-500">
                      {color?.name}
                      {item.size ? ` · ${item.size}` : ''}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex h-8 items-center rounded-md border border-zinc-300">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, -1)}
                          aria-label="Decrease"
                          className="inline-flex h-full w-7 items-center justify-center text-zinc-600 hover:text-zinc-950 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, 1)}
                          aria-label="Increase"
                          className="inline-flex h-full w-7 items-center justify-center text-zinc-600 hover:text-zinc-950 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                        {formatMoney(product.price * item.quantity, currency)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary & Checkout CTA */}
        {detailed.length > 0 && (
          <div className="border-t border-zinc-200 bg-zinc-50 p-6 space-y-4">
            <form onSubmit={handlePromoSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Промокод (VEYORA10)"
                  className="h-9 w-full rounded-lg border border-zinc-300 bg-white pl-8 pr-3 text-xs text-zinc-950 focus:border-violet-700 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-9 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-900 hover:border-violet-700 hover:text-violet-700 cursor-pointer"
              >
                OK
              </button>
            </form>
            {promoMsg && <p className="text-xs text-zinc-600">{promoMsg}</p>}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>{language === 'en' ? 'Subtotal' : language === 'uz' ? 'Mahsulotlar' : 'Товары'}</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(subtotal, currency)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-violet-700 font-medium">
                  <span>{cleanedPromo}</span>
                  <span className="font-mono tabular-nums">
                    −{formatMoney(discount, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-bold text-zinc-950">
                <span>{language === 'en' ? 'Total' : language === 'uz' ? 'Jami' : 'Итого'}</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(totalAfterDiscount, currency)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="h-12 w-full rounded-lg bg-violet-700 text-sm font-semibold text-white transition-colors hover:bg-violet-800 cursor-pointer"
            >
              {language === 'en'
                ? 'Proceed to Checkout'
                : language === 'uz'
                ? 'Buyurtmani rasmiylashtirish'
                : 'Оформить заказ'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
