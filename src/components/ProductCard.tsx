import React, { useState } from 'react';
import { Check, Heart, ShoppingBag, Star } from 'lucide-react';
import {
  CATEGORY_LABELS_I18N,
  formatMoney,
  UI_TEXT,
} from '../i18n/translations';
import { CurrencyCode, LanguageCode, Product } from '../types/shop';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  language?: LanguageCode;
  currency?: CurrencyCode;
  onOpenProduct: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isFavorite,
  language = 'ru',
  currency = 'RUB',
  onOpenProduct,
  onToggleFavorite,
  onAddToCart,
}) => {
  const [justAdded, setJustAdded] = useState(false);
  const t = UI_TEXT[language];
  const catLabel =
    CATEGORY_LABELS_I18N[language][product.category] || product.categoryLabel;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const handleFavClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite(product.id);
  };

  const discountPercent =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : null;

  return (
    <article
      onClick={() => onOpenProduct(product.id)}
      className="group flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md cursor-pointer"
    >
      <div>
        {/* Product Studio Visual */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F5F7]">
          <ProductVisual
            title={product.title}
            archetype={product.archetype}
            studioImage={product.studioImage}
            images={product.images}
            angle={product.archetype === 'smartphone' ? 'back' : 'front'}
            colorHex={product.colors[0]?.hex}
            secondaryHex={product.colors[0]?.secondaryHex}
            fit="contain"
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <button
            type="button"
            onClick={handleFavClick}
            aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
            className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-zinc-700 shadow-sm backdrop-blur-sm transition-colors hover:bg-white hover:text-zinc-950 cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${
                isFavorite ? 'fill-zinc-950 text-zinc-950' : ''
              }`}
            />
          </button>
          {discountPercent !== null && (
            <span className="absolute left-3 top-3 text-xs font-semibold text-white bg-violet-700 px-2 py-0.5 rounded-md tabular-nums">
              −{discountPercent}%
            </span>
          )}
        </div>

        {/* Clean Metadata & Title */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="font-medium text-zinc-700">{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{catLabel}</span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug text-zinc-950 group-hover:underline decoration-violet-600 underline-offset-4">
            {product.title}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-500">
            {product.shortDescription}
          </p>

          {/* Rating line */}
          <div className="mt-3 flex items-center gap-2 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1 font-medium text-zinc-900 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              {product.rating.toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {product.reviewCount}{' '}
              {language === 'en'
                ? 'reviews'
                : language === 'uz'
                ? 'sharh'
                : 'отзывов'}
            </span>
          </div>
        </div>
      </div>

      {/* Price & Action Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="font-mono text-base font-semibold text-zinc-950 tabular-nums">
            {formatMoney(product.price, currency)}
          </div>
          {product.oldPrice && (
            <div className="font-mono text-xs text-zinc-400 line-through tabular-nums">
              {formatMoney(product.oldPrice, currency)}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={!product.inStock}
          className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            justAdded
              ? 'bg-emerald-700 text-white'
              : 'bg-zinc-950 text-white hover:bg-violet-700 disabled:bg-zinc-200 disabled:text-zinc-500'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>{t.inCart}</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{t.addToCart}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
};
