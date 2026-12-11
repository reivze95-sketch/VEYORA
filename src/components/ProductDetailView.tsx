import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Heart,
  HelpCircle,
  Info,
  Maximize2,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  ThumbsUp,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CATEGORY_LABELS_I18N,
  formatMoney,
  UI_TEXT,
} from '../i18n/translations';
import { catalogRepository } from '../services/catalogRepository';
import {
  AuthUser,
  CurrencyCode,
  LanguageCode,
  Order,
  Product,
  ProductAngleType,
  ProductQuestion,
  Review,
  UserProfile,
} from '../types/shop';
import { ProductVisual } from './ProductVisual';

interface ProductDetailViewProps {
  product: Product;
  isFavorite: boolean;
  orders: Order[];
  userProfile: UserProfile;
  authUser: AuthUser | null;
  language: LanguageCode;
  currency: CurrencyCode;
  onBack: () => void;
  onSelectCategory: (cat: Product['category']) => void;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (
    product: Product,
    options: { colorId: string; size?: string; quantity: number }
  ) => void;
  onBuyNow: (
    product: Product,
    options: { colorId: string; size?: string; quantity: number }
  ) => void;
}

type ReviewSort = 'newest' | 'helpful' | 'rating_high' | 'rating_low';

interface GallerySlot {
  key: string;
  imageId?: string;
  angle: ProductAngleType;
  label: string;
  caption: string;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  isFavorite,
  orders,
  userProfile,
  authUser,
  language,
  currency,
  onBack,
  onSelectCategory,
  onToggleFavorite,
  onAddToCart,
  onBuyNow,
}) => {
  const t = UI_TEXT[language];
  const catLabel =
    CATEGORY_LABELS_I18N[language][product.category] || product.categoryLabel;

  const gallerySlots: GallerySlot[] = useMemo(() => {
    if (product.images && product.images.length > 0) {
      return product.images.map((img, idx) => ({
        key: img.id || `img-${idx}`,
        imageId: img.id,
        angle: img.angle,
        label: img.label || `Фото ${idx + 1}`,
        caption: img.caption || img.label || product.title,
      }));
    }
    return product.angles.map((a) => ({
      key: a.id,
      angle: a.id,
      label: a.label,
      caption: a.caption,
    }));
  }, [product]);

  const initialSlot = useMemo(() => {
    if (product.images && product.images.length > 0) {
      const primary = product.images.find((i) => i.isPrimary) || product.images[0];
      return (
        gallerySlots.find((s) => s.imageId === primary.id) || gallerySlots[0]
      );
    }
    const defaultAngle: ProductAngleType =
      product.archetype === 'smartphone' ? 'back' : 'front';
    return (
      gallerySlots.find((s) => s.angle === defaultAngle) || gallerySlots[0]
    );
  }, [product, gallerySlots]);

  const [selectedSlotKey, setSelectedSlotKey] = useState<string>(
    initialSlot?.key || 'front'
  );
  const [selectedColorId, setSelectedColorId] = useState<string>(
    product.colors[0]?.id || ''
  );
  const [selectedSize, setSelectedSize] = useState<string | undefined>(
    product.sizes?.[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Hover & Lightbox Zoom
  const [isHoverZoom, setIsHoverZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxScale, setLightboxScale] = useState(1.5);

  // Reviews & Q&A state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [activeCommunityTab, setActiveCommunityTab] = useState<'reviews' | 'qa'>(
    'reviews'
  );
  const [reviewSort, setReviewSort] = useState<ReviewSort>('newest');
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({});

  // Review Form
  const defaultAuthorName = authUser?.name || userProfile.name || '';
  const [revAuthor, setRevAuthor] = useState(defaultAuthorName);
  const [revRating, setRevRating] = useState(5);
  const [revPros, setRevPros] = useState('');
  const [revCons, setRevCons] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revSuccess, setRevSuccess] = useState(false);

  // Q&A Form
  const [qAuthor, setQAuthor] = useState(defaultAuthorName);
  const [qText, setQText] = useState('');
  const [qError, setQError] = useState('');
  const [qSubmitting, setQSubmitting] = useState(false);

  useEffect(() => {
    setSelectedSlotKey(initialSlot?.key || 'front');
    setSelectedColorId(product.colors[0]?.id || '');
    setSelectedSize(product.sizes?.[0]);
    setQuantity(1);
    setRatingFilter(null);
    setRevSuccess(false);

    let active = true;
    Promise.all([
      catalogRepository.getReviews(product.id),
      catalogRepository.getQuestions(product.id),
    ]).then(([loadedReviews, loadedQuestions]) => {
      if (!active) return;
      setReviews(loadedReviews);
      setQuestions(loadedQuestions);
    });

    return () => {
      active = false;
    };
  }, [product, initialSlot]);

  useEffect(() => {
    if (authUser?.name) {
      setRevAuthor((prev) => prev || authUser.name);
      setQAuthor((prev) => prev || authUser.name);
    }
  }, [authUser]);

  const activeSlot =
    gallerySlots.find((s) => s.key === selectedSlotKey) || gallerySlots[0];

  const selectedColor =
    product.colors.find((c) => c.id === selectedColorId) || product.colors[0];

  const hasPurchasedProduct = useMemo(() => {
    return orders.some((order) =>
      order.items.some((item) => item.productId === product.id)
    );
  }, [orders, product.id]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return product.rating;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / reviews.length;
  }, [reviews, product.rating]);

  const ratingBreakdown = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      counts[r.rating] = (counts[r.rating] || 0) + 1;
    });
    return counts;
  }, [reviews]);

  const filteredAndSortedReviews = useMemo(() => {
    const base =
      ratingFilter !== null
        ? reviews.filter((r) => r.rating === ratingFilter)
        : [...reviews];

    base.sort((a, b) => {
      if (reviewSort === 'helpful') {
        const aHelp = a.helpfulCount + (helpfulVotes[a.id] ? 1 : 0);
        const bHelp = b.helpfulCount + (helpfulVotes[b.id] ? 1 : 0);
        return bHelp - aHelp;
      }
      if (reviewSort === 'rating_high') return b.rating - a.rating;
      if (reviewSort === 'rating_low') return a.rating - b.rating;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return base;
  }, [reviews, ratingFilter, reviewSort, helpfulVotes]);

  const handleMouseMoveZoom = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleAdd = () => {
    onAddToCart(product, {
      colorId: selectedColor?.id || '',
      size: selectedSize,
      quantity,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1500);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError('');
    if (revAuthor.trim().length < 2) {
      setRevError('Укажите ваше имя (минимум 2 символа).');
      return;
    }
    if (revComment.trim().length < 5) {
      setRevError('Напишите комментарий о товаре (минимум 5 символов).');
      return;
    }
    setRevSubmitting(true);
    try {
      const created = await catalogRepository.submitReview(product.id, {
        author: revAuthor.trim(),
        rating: revRating,
        pros: revPros.trim(),
        cons: revCons.trim(),
        comment: revComment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setRevPros('');
      setRevCons('');
      setRevComment('');
      setRevSuccess(true);
    } finally {
      setRevSubmitting(false);
    }
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setQError('');
    if (qAuthor.trim().length < 2 || qText.trim().length < 5) {
      setQError('Укажите имя и вопрос (минимум 5 символов).');
      return;
    }
    setQSubmitting(true);
    try {
      const created = await catalogRepository.submitQuestion(product.id, {
        author: qAuthor.trim(),
        question: qText.trim(),
      });
      setQuestions((prev) => [created, ...prev]);
      setQText('');
    } finally {
      setQSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-zinc-500 sm:text-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-medium text-zinc-700 hover:text-zinc-950 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.backToCatalog}</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => onSelectCategory(product.category)}
          className="hover:text-zinc-950 cursor-pointer"
        >
          {catLabel}
        </button>
        <span aria-hidden="true">/</span>
        <span className="truncate text-zinc-950 font-medium">{product.title}</span>
      </nav>

      {/* Main PDP Split: Sticky Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        {/* Left: Multi-angle Gallery + Interactive Zoom */}
        <div className="lg:sticky lg:top-32 space-y-4">
          <div
            className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-[#F5F5F7] cursor-zoom-in"
            onMouseEnter={() => setIsHoverZoom(true)}
            onMouseLeave={() => setIsHoverZoom(false)}
            onMouseMove={handleMouseMoveZoom}
            onClick={() => {
              setLightboxScale(1.6);
              setLightboxOpen(true);
            }}
          >
            <div
              className="h-full w-full transition-transform duration-150 ease-out"
              style={
                isHoverZoom
                  ? {
                      transform: 'scale(1.85)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }
                  : undefined
              }
            >
              <ProductVisual
                title={product.title}
                archetype={product.archetype}
                studioImage={product.studioImage}
                images={product.images}
                activeImageId={activeSlot?.imageId}
                angle={activeSlot?.angle || 'front'}
                colorHex={selectedColor?.hex}
                secondaryHex={selectedColor?.secondaryHex}
                fit="contain"
                className="h-full w-full"
                alt={`${product.title} — ${activeSlot?.label || ''}`}
              />
            </div>

            {activeSlot && (
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-medium text-zinc-800 backdrop-blur-sm">
                {activeSlot.label}: {activeSlot.caption}
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxScale(1.6);
                setLightboxOpen(true);
              }}
              aria-label="Zoom"
              className="absolute right-3 top-3 inline-flex h-10 items-center gap-1.5 rounded-lg bg-white/90 px-3 text-xs font-medium text-zinc-900 shadow-sm backdrop-blur-sm transition-colors hover:bg-white cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>{language === 'en' ? 'Zoom' : language === 'uz' ? 'Kattalashtirish' : 'Увеличить'}</span>
            </button>
          </div>

          {/* Multi-Photo Thumbnail Strip (4 angles or up to 10 seller photos) */}
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
            {gallerySlots.map((slot) => {
              const isSelected = activeSlot?.key === slot.key;
              return (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => setSelectedSlotKey(slot.key)}
                  className={`group overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-violet-700 ring-1 ring-violet-700'
                      : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <div className="aspect-[4/3] w-full bg-[#F5F5F7]">
                    <ProductVisual
                      title={product.title}
                      archetype={product.archetype}
                      studioImage={product.studioImage}
                      images={product.images}
                      activeImageId={slot.imageId}
                      angle={slot.angle}
                      colorHex={selectedColor?.hex}
                      secondaryHex={selectedColor?.secondaryHex}
                      fit="contain"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="bg-white px-2 py-1.5 text-center text-[11px] font-medium text-zinc-800 truncate">
                    {slot.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-900">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>SKU {product.sku}</span>
              {product.sellerName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{product.sellerName}</span>
                </>
              )}
            </div>
            <span
              className={`font-medium ${
                product.inStock ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {product.inStock
                ? `${language === 'en' ? 'In stock' : language === 'uz' ? 'Mavjud' : 'В наличии'} (${product.stockCount})`
                : language === 'en'
                ? 'Out of stock'
                : language === 'uz'
                ? 'Mavjud emas'
                : 'Нет в наличии'}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {product.title}
          </h1>

          {/* Rating & Reviews Anchor */}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <a
              href="#reviews"
              className="inline-flex items-center gap-1.5 font-semibold text-zinc-950 hover:underline tabular-nums"
            >
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              <span>{averageRating.toFixed(1)}</span>
            </a>
            <span className="text-zinc-300" aria-hidden="true">
              ·
            </span>
            <a
              href="#reviews"
              className="text-zinc-600 hover:text-zinc-950 hover:underline tabular-nums"
            >
              {reviews.length} {t.reviewsTab.toLowerCase()}
            </a>
            <span className="text-zinc-300" aria-hidden="true">
              ·
            </span>
            <a
              href="#reviews"
              onClick={() => setActiveCommunityTab('qa')}
              className="text-zinc-600 hover:text-zinc-950 hover:underline tabular-nums"
            >
              {questions.length} {t.qaTab.toLowerCase()}
            </a>
          </div>

          {/* Price Block */}
          <div className="mt-6 flex items-baseline gap-3 border-y border-zinc-100 py-5">
            <span className="font-mono text-3xl font-bold text-zinc-950 tabular-nums">
              {formatMoney(product.price, currency)}
            </span>
            {product.oldPrice && (
              <>
                <span className="font-mono text-base text-zinc-400 line-through tabular-nums">
                  {formatMoney(product.oldPrice, currency)}
                </span>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  −{formatMoney(product.oldPrice - product.price, currency)}
                </span>
              </>
            )}
          </div>

          {/* Color Selector */}
          {product.colors.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">
                  {language === 'en' ? 'Color:' : language === 'uz' ? 'Rang:' : 'Цвет:'}
                </span>
                <span className="font-medium text-zinc-950">
                  {selectedColor?.name}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {product.colors.map((color) => {
                  const active = color.id === selectedColor?.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => setSelectedColorId(color.id)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-zinc-950 bg-zinc-50 text-zinc-950'
                          : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/15"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size / Configuration Selector */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">
                  {language === 'en'
                    ? 'Variant / Size:'
                    : language === 'uz'
                    ? 'Variant / Oʻlcham:'
                    : 'Вариант / Размер:'}
                </span>
                <span className="font-medium text-zinc-950">{selectedSize}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = size === selectedSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[3.25rem] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-violet-700 bg-violet-700 text-white'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-violet-700'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Buy Actions */}
          <div className="mt-7 space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 items-center rounded-lg border border-zinc-300 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease"
                  className="inline-flex h-full w-10 items-center justify-center text-zinc-600 hover:text-zinc-950 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, product.stockCount), q + 1))
                  }
                  aria-label="Increase"
                  className="inline-flex h-full w-10 items-center justify-center text-zinc-600 hover:text-zinc-950 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={!product.inStock}
                className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  addedFeedback
                    ? 'bg-emerald-700 text-white'
                    : 'bg-violet-700 text-white hover:bg-violet-800 disabled:bg-zinc-300'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{t.inCart}</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>{t.addToCart}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(product.id)}
                aria-label="Favorite"
                className="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-zinc-300 text-zinc-700 transition-colors hover:border-zinc-950 hover:text-zinc-950 cursor-pointer"
              >
                <Heart
                  className={`h-5 w-5 ${
                    isFavorite ? 'fill-zinc-950 text-zinc-950' : ''
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onBuyNow(product, {
                  colorId: selectedColor?.id || '',
                  size: selectedSize,
                  quantity,
                })
              }
              disabled={!product.inStock}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-zinc-950 bg-white text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 cursor-pointer"
            >
              <span>{t.buyNow}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Delivery & Demo Assurance */}
          <div className="mt-6 space-y-2.5 border-t border-zinc-100 pt-5 text-xs text-zinc-600">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-zinc-500 shrink-0" />
              <span>
                {language === 'en'
                  ? `Estimated delivery from 1 day · Free over ${formatMoney(15000, currency)}`
                  : language === 'uz'
                  ? `Yetkazib berish 1 kundan boshlab · ${formatMoney(15000, currency)} dan bepul`
                  : `Расчётная доставка курьером от 1 дня · Бесплатно от ${formatMoney(15000, currency)}`}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-zinc-500 shrink-0" />
              <span>{t.demoNote}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Specifications */}
      <div className="mt-14 grid gap-10 border-t border-zinc-200 pt-10 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold text-zinc-950">{t.descTitle}</h2>
          <p className="mt-3 text-base leading-relaxed text-zinc-700">
            {product.description}
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-zinc-950">{t.specsTitle}</h2>
          <dl className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200">
            {product.specs.map((spec) => (
              <div
                key={spec.label}
                className="grid grid-cols-[140px_1fr] gap-4 py-3 text-sm sm:grid-cols-[180px_1fr]"
              >
                <dt className="text-zinc-500">{spec.label}</dt>
                <dd className="font-medium text-zinc-950">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Reviews & Q&A Section */}
      <section id="reviews" className="mt-16 border-t border-zinc-200 pt-12">
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-700 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 text-zinc-500 shrink-0" />
          <div>
            <strong className="font-semibold text-zinc-950">
              Прозрачность данных:
            </strong>{' '}
            базовые отзывы помечены как{' '}
            <span className="font-medium text-zinc-950">Демонстрационные</span>.
            Отзывы, оставленные вами после тестового заказа, сохраняются в базе сервера и локально.
          </div>
        </div>

        {/* Section Tabs: Reviews vs Q&A */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveCommunityTab('reviews')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                activeCommunityTab === 'reviews'
                  ? 'bg-violet-700 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>{t.reviewsTab} ({reviews.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveCommunityTab('qa')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                activeCommunityTab === 'qa'
                  ? 'bg-violet-700 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              <span>{t.qaTab} ({questions.length})</span>
            </button>
          </div>

          {activeCommunityTab === 'reviews' && (
            <select
              value={reviewSort}
              onChange={(e) => setReviewSort(e.target.value as ReviewSort)}
              aria-label="Sort reviews"
              className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 focus:border-zinc-950 focus:outline-none cursor-pointer"
            >
              <option value="newest">Сначала новые</option>
              <option value="helpful">Сначала полезные</option>
              <option value="rating_high">Высокий рейтинг</option>
              <option value="rating_low">Низкий рейтинг</option>
            </select>
          )}
        </div>

        {activeCommunityTab === 'reviews' ? (
          <div className="mt-8 grid gap-10 lg:grid-cols-[320px_1fr]">
            {/* Left Rating Summary & Leave Review Box */}
            <div className="space-y-6">
              <div className="rounded-xl border border-zinc-200 bg-white p-5">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-4xl font-bold text-zinc-950 tabular-nums">
                    {averageRating.toFixed(1)}
                  </span>
                  <div className="text-xs text-zinc-500">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= Math.round(averageRating)
                              ? 'fill-amber-500 text-amber-500'
                              : 'text-zinc-300'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="mt-1 tabular-nums">
                      На основе {reviews.length} оценок
                    </div>
                  </div>
                </div>

                {/* Rating Distribution Bars */}
                <div className="mt-5 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingBreakdown[star] || 0;
                    const pct =
                      reviews.length > 0
                        ? Math.round((count / reviews.length) * 100)
                        : 0;
                    const isActive = ratingFilter === star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setRatingFilter(isActive ? null : star)
                        }
                        className={`flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-xs transition-colors cursor-pointer ${
                          isActive ? 'bg-zinc-100 font-semibold' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <span className="w-8 text-left tabular-nums text-zinc-700">
                          {star} ★
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className="h-full bg-zinc-900"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-7 text-right tabular-nums text-zinc-500">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {ratingFilter !== null && (
                  <button
                    type="button"
                    onClick={() => setRatingFilter(null)}
                    className="mt-3 text-xs font-medium text-zinc-950 underline underline-offset-4 cursor-pointer"
                  >
                    Показать все оценки
                  </button>
                )}
              </div>

              {/* Leave a Review Form (unlocked after demo purchase) */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5">
                <h3 className="text-base font-bold text-zinc-950">
                  Оставить отзыв
                </h3>

                {!hasPurchasedProduct ? (
                  <div className="mt-3 space-y-3 text-sm text-zinc-600">
                    <p>
                      Чтобы исключить фейковые оценки, оставлять отзыв можно
                      после оформления заказа на этот товар.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onBuyNow(product, {
                          colorId: selectedColor?.id || '',
                          size: selectedSize,
                          quantity: 1,
                        })
                      }
                      className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
                    >
                      Оформить тестовый заказ и оценить
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="mt-4 space-y-3">
                    <div className="text-xs font-medium text-emerald-700">
                      Покупка подтверждена в истории ваших заказов
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">
                        Ваша оценка
                      </label>
                      <div className="mt-1 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRevRating(star)}
                            className="p-1 cursor-pointer"
                            aria-label={`Rate ${star}`}
                          >
                            <Star
                              className={`h-6 w-6 ${
                                star <= revRating
                                  ? 'fill-amber-500 text-amber-500'
                                  : 'text-zinc-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">
                        Имя
                      </label>
                      <input
                        type="text"
                        value={revAuthor}
                        onChange={(e) => setRevAuthor(e.target.value)}
                        placeholder="Ваше имя"
                        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">
                        Плюсы
                      </label>
                      <input
                        type="text"
                        value={revPros}
                        onChange={(e) => setRevPros(e.target.value)}
                        placeholder="Что понравилось?"
                        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">
                        Минусы
                      </label>
                      <input
                        type="text"
                        value={revCons}
                        onChange={(e) => setRevCons(e.target.value)}
                        placeholder="Что можно улучшить?"
                        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">
                        Комментарий
                      </label>
                      <textarea
                        rows={3}
                        value={revComment}
                        onChange={(e) => setRevComment(e.target.value)}
                        placeholder="Поделитесь впечатлением от использования..."
                        className="mt-1 w-full rounded-lg border border-zinc-300 p-3 text-sm focus:border-zinc-950 focus:outline-none"
                      />
                    </div>

                    {revError && (
                      <p className="text-xs font-medium text-red-600">{revError}</p>
                    )}
                    {revSuccess && (
                      <p className="text-xs font-medium text-emerald-700">
                        Спасибо! Отзыв опубликован и сохранён.
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={revSubmitting}
                      className="h-10 w-full rounded-lg bg-zinc-950 text-sm font-semibold text-white hover:bg-zinc-800 disabled:bg-zinc-400 cursor-pointer"
                    >
                      {revSubmitting ? 'Публикация...' : 'Опубликовать отзыв'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
              {filteredAndSortedReviews.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                  Отзывов с выбранной оценкой пока нет.
                </div>
              ) : (
                filteredAndSortedReviews.map((review) => {
                  const voted = Boolean(helpfulVotes[review.id]);
                  const helpfulTotal = review.helpfulCount + (voted ? 1 : 0);
                  return (
                    <article
                      key={review.id}
                      className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold text-zinc-950">
                            {review.author}
                          </span>
                          <span className="text-zinc-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-zinc-500 tabular-nums">
                            {review.createdAt}
                          </span>
                          <span className="text-zinc-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs font-medium text-zinc-600">
                            {review.isDemo
                              ? 'Демо-отзыв'
                              : 'Отзыв покупателя'}
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-4 w-4 ${
                                s <= review.rating
                                  ? 'fill-amber-500 text-amber-500'
                                  : 'text-zinc-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 space-y-2 text-sm">
                        <p className="text-zinc-800">
                          <span className="font-semibold text-emerald-800">
                            Плюсы:{' '}
                          </span>
                          {review.pros}
                        </p>
                        <p className="text-zinc-800">
                          <span className="font-semibold text-zinc-700">
                            Минусы:{' '}
                          </span>
                          {review.cons}
                        </p>
                        <p className="pt-1 leading-relaxed text-zinc-700">
                          {review.comment}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setHelpfulVotes((prev) => ({
                              ...prev,
                              [review.id]: !prev[review.id],
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            voted
                              ? 'border-zinc-950 bg-zinc-950 text-white'
                              : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span className="tabular-nums">
                            Полезно ({helpfulTotal})
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* Q&A Tab */
          <div className="mt-8 grid gap-10 lg:grid-cols-[340px_1fr]">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 h-fit">
              <h3 className="text-base font-bold text-zinc-950">
                Задать вопрос о товаре
              </h3>
              <form onSubmit={handleSubmitQuestion} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    Ваше имя
                  </label>
                  <input
                    type="text"
                    value={qAuthor}
                    onChange={(e) => setQAuthor(e.target.value)}
                    placeholder="Имя"
                    className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    Вопрос
                  </label>
                  <textarea
                    rows={3}
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Спросите о комплектации, размерах или совместимости..."
                    className="mt-1 w-full rounded-lg border border-zinc-300 p-3 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                {qError && (
                  <p className="text-xs font-medium text-red-600">{qError}</p>
                )}
                <button
                  type="submit"
                  disabled={qSubmitting}
                  className="h-10 w-full rounded-lg bg-zinc-950 text-sm font-semibold text-white hover:bg-zinc-800 cursor-pointer"
                >
                  {qSubmitting ? 'Отправка...' : 'Отправить вопрос'}
                </button>
              </form>
            </div>

            <div className="space-y-4">
              {questions.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                  Вопросов по этому товару пока нет. Задайте первый вопрос!
                </div>
              ) : (
                questions.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-zinc-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>
                        Вопрос от{' '}
                        <strong className="text-zinc-900">{item.author}</strong>{' '}
                        · {item.isDemo ? 'Демо-вопрос' : 'Ваш вопрос'}
                      </span>
                      <span className="tabular-nums">{item.createdAt}</span>
                    </div>
                    <p className="mt-2 font-semibold text-zinc-950">
                      {item.question}
                    </p>
                    <div className="mt-3 rounded-lg bg-zinc-50 p-3.5 text-sm text-zinc-700">
                      {item.answer}
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* Fullscreen Zoom Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">
                {product.title} — {activeSlot?.label || ''}
              </div>
              <div className="text-xs text-zinc-400">
                {Math.round(lightboxScale * 100)}%
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setLightboxScale((s) => Math.max(1, Number((s - 0.5).toFixed(1))))
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxScale((s) => Math.min(3, Number((s + 0.5).toFixed(1))))
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-6 flex items-center justify-center">
            <div
              className="aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-2xl bg-[#F5F5F7] transition-transform duration-200"
              style={{ transform: `scale(${lightboxScale})` }}
            >
              <ProductVisual
                title={product.title}
                archetype={product.archetype}
                studioImage={product.studioImage}
                images={product.images}
                activeImageId={activeSlot?.imageId}
                angle={activeSlot?.angle || 'front'}
                colorHex={selectedColor?.hex}
                secondaryHex={selectedColor?.secondaryHex}
                fit="contain"
                className="h-full w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2 border-t border-white/10 px-4 py-4">
            {gallerySlots.map((slot) => (
              <button
                key={slot.key}
                type="button"
                onClick={() => setSelectedSlotKey(slot.key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer ${
                  activeSlot?.key === slot.key
                    ? 'bg-white text-zinc-950'
                    : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                }`}
              >
                {slot.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
