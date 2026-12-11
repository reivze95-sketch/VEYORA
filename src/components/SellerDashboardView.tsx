import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  Star,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { formatMoney } from '../i18n/translations';
import { catalogRepository } from '../services/catalogRepository';
import {
  AuthUser,
  CategoryId,
  CurrencyCode,
  Product,
  ProductAngleType,
  ProductGalleryImage,
} from '../types/shop';
import { isSafeImageSrc, ProductVisual } from './ProductVisual';

interface SellerDashboardViewProps {
  user: AuthUser;
  currency: CurrencyCode;
  onProductChanged: () => void;
  onOpenProduct: (productId: string) => void;
  onRequestAuth: () => void;
}

const ANGLE_OPTIONS: { id: ProductAngleType; label: string }[] = [
  { id: 'front', label: 'Вид спереди' },
  { id: 'back', label: 'Вид сзади' },
  { id: 'side', label: 'Вид сбоку' },
  { id: 'closeup', label: 'Крупный план' },
  { id: 'extra', label: 'Дополнительное фото' },
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });
}

export const SellerDashboardView: React.FC<SellerDashboardViewProps> = ({
  user,
  currency,
  onProductChanged,
  onOpenProduct,
  onRequestAuth,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState(user.shopName || '');
  const [category, setCategory] = useState<CategoryId>('computers');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [stockCount, setStockCount] = useState('10');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [images, setImages] = useState<ProductGalleryImage[]>([]);

  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoAngleInput, setPhotoAngleInput] = useState<ProductAngleType>('front');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const list = await catalogRepository.getSellerProducts();
      setProducts(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user.role === 'seller' || user.role === 'admin') {
      loadProducts();
    }
  }, [user]);

  if (user.role !== 'seller' && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <Store className="mx-auto h-12 w-12 text-violet-700/60" />
        <div className="mt-3 text-xs font-semibold uppercase tracking-wider text-violet-700">
          VEYORA Seller Center
        </div>
        <h1 className="mt-1 text-2xl font-bold text-zinc-950">
          Кабинет продавца VEYORA
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Для добавления товаров и загрузки фотографий войдите под аккаунтом продавца.
        </p>
        <button
          type="button"
          onClick={onRequestAuth}
          className="mt-6 h-11 rounded-lg bg-violet-700 px-6 text-sm font-semibold text-white hover:bg-violet-800 cursor-pointer"
        >
          Войти или зарегистрироваться как продавец
        </button>
      </div>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setBrand(user.shopName || '');
    setCategory('computers');
    setPrice('');
    setOldPrice('');
    setStockCount('10');
    setShortDescription('');
    setDescription('');
    setKeywords('');
    setImages([]);
    setPhotoUrlInput('');
    setErrorMsg('');
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setTitle(product.title);
    setBrand(product.brand);
    setCategory(product.category);
    setPrice(String(product.price));
    setOldPrice(product.oldPrice ? String(product.oldPrice) : '');
    setStockCount(String(product.stockCount));
    setShortDescription(product.shortDescription);
    setDescription(product.description);
    setKeywords(product.keywords.join(', '));
    setImages(
      product.images && product.images.length > 0
        ? product.images
        : product.studioImage
        ? [
            {
              id: `img-seed-${product.id}`,
              url: product.studioImage,
              angle: 'front',
              label: 'Основное фото',
              isPrimary: true,
              source: 'seller-upload',
            },
          ]
        : []
    );
    setStatusMsg('');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setErrorMsg('');
    if (files.length === 0) return;

    const remainingSlots = 10 - images.length;
    if (remainingSlots <= 0) {
      setErrorMsg('Максимум 10 фотографий для одного товара.');
      return;
    }

    const accepted: ProductGalleryImage[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setErrorMsg('Поддерживаются только JPG, PNG и WebP.');
        continue;
      }
      if (file.size > 1_800_000) {
        setErrorMsg('Размер каждого фото не должен превышать 1.8 МБ.');
        continue;
      }
      const dataUrl = await fileToDataUrl(file);
      const angleObj =
        ANGLE_OPTIONS.find((a) => a.id === photoAngleInput) || ANGLE_OPTIONS[0];
      accepted.push({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: dataUrl,
        angle: photoAngleInput,
        label: angleObj.label,
        isPrimary: images.length === 0 && accepted.length === 0,
        source: 'seller-upload',
      });
    }

    setImages((prev) => [...prev, ...accepted]);
    e.target.value = '';
  };

  const handleAddPhotoUrl = () => {
    setErrorMsg('');
    if (images.length >= 10) {
      setErrorMsg('Максимум 10 фотографий для одного товара.');
      return;
    }
    const clean = photoUrlInput.trim();
    if (!isSafeImageSrc(clean)) {
      setErrorMsg('Введите корректную HTTPS-ссылку на изображение (JPG, PNG, WebP).');
      return;
    }
    const angleObj =
      ANGLE_OPTIONS.find((a) => a.id === photoAngleInput) || ANGLE_OPTIONS[0];
    setImages((prev) => [
      ...prev,
      {
        id: `img-${Date.now()}-${prev.length}`,
        url: clean,
        angle: photoAngleInput,
        label: angleObj.label,
        isPrimary: prev.length === 0,
        source: 'seller-upload',
      },
    ]);
    setPhotoUrlInput('');
  };

  const setPrimaryPhoto = (id: string) => {
    setImages((prev) =>
      prev.map((img) => ({ ...img, isPrimary: img.id === id }))
    );
  };

  const removePhoto = (id: string) => {
    setImages((prev) => {
      const next = prev.filter((img) => img.id !== id);
      if (next.length > 0 && !next.some((img) => img.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const movePhoto = (index: number, delta: -1 | 1) => {
    setImages((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    const numPrice = Number(price);
    if (title.trim().length < 3 || brand.trim().length < 2 || !Number.isFinite(numPrice) || numPrice <= 0) {
      setErrorMsg('Заполните название (мин. 3 символа), бренд и цену.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await catalogRepository.updateSellerProduct(editingId, {
          title: title.trim(),
          brand: brand.trim(),
          price: numPrice,
          stockCount: Math.max(0, Number(stockCount) || 0),
          shortDescription: shortDescription.trim(),
          description: description.trim(),
          images,
        });
        setStatusMsg('Товар и фотографии обновлены в базе данных.');
      } else {
        await catalogRepository.createSellerProduct({
          title: title.trim(),
          brand: brand.trim(),
          category,
          price: numPrice,
          oldPrice: oldPrice ? Number(oldPrice) : undefined,
          stockCount: Math.max(0, Number(stockCount) || 10),
          shortDescription: shortDescription.trim() || title.trim(),
          description: description.trim() || shortDescription.trim() || title.trim(),
          keywords,
          images,
        });
        setStatusMsg('Товар опубликован в каталоге VEYORA и доступен в поиске.');
      }
      resetForm();
      await loadProducts();
      onProductChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await catalogRepository.deleteSellerProduct(id);
      await loadProducts();
      onProductChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка удаления');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            VEYORA Seller Center
          </div>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Кабинет продавца · {user.shopName || user.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Управление товарами и фотогалереей (до 10 фотографий для каждого товара).
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="h-10 rounded-lg border border-zinc-300 px-4 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            Создать новый товар
          </button>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        {/* Product & 10-Photo Editor Form */}
        <form
          onSubmit={handleSaveProduct}
          className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-zinc-950">
            {editingId ? 'Редактирование товара' : 'Новый товар в каталог'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Название товара
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Например, Компьютер Apex Workstation i9 / 64 ГБ"
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Бренд
              </label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Категория
              </label>
              <select
                value={category}
                disabled={Boolean(editingId)}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-zinc-950 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Цена (₽)
              </label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Количество на складе
              </label>
              <input
                type="number"
                min={0}
                value={stockCount}
                onChange={(e) => setStockCount(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Краткое описание
              </label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Основные параметры в одну строку"
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Подробное описание
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 p-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Ключевые слова для поиска (через запятую)
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="компьютер, пк, desktop, kompyuter"
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>
          </div>

          {/* Seller Multi-Photo Uploader (up to 10 images) */}
          <div className="border-t border-zinc-200 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-950">
                Фотографии товара ({images.length} / 10)
              </h3>
              <select
                value={photoAngleInput}
                onChange={(e) => setPhotoAngleInput(e.target.value as ProductAngleType)}
                aria-label="Ракурс для загружаемого фото"
                className="h-8 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800"
              >
                {ANGLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-zinc-950 bg-zinc-50 px-4 text-xs font-semibold text-zinc-950 hover:bg-zinc-100">
                <Upload className="h-4 w-4" />
                <span>Загрузить с устройства (JPG/PNG/WebP)</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFilesSelected}
                  className="hidden"
                />
              </label>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="url"
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="Или вставьте HTTPS-ссылку на фото товара..."
                className="h-9 flex-1 rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-300 px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Добавить</span>
              </button>
            </div>

            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    className={`overflow-hidden rounded-xl border bg-white ${
                      img.isPrimary ? 'border-violet-700 ring-1 ring-violet-700' : 'border-zinc-200'
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-[#F5F5F7]">
                      <img
                        src={img.url}
                        alt={img.label}
                        className="h-full w-full object-contain p-1.5"
                      />
                      {img.isPrimary && (
                        <span className="absolute left-1.5 top-1.5 rounded bg-violet-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Главная
                        </span>
                      )}
                    </div>
                    <div className="p-2 space-y-1.5">
                      <div className="truncate text-[11px] font-medium text-zinc-700">
                        {img.label}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => setPrimaryPhoto(img.id)}
                          title="Сделать главной"
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold cursor-pointer ${
                            img.isPrimary
                              ? 'bg-violet-700 text-white'
                              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                          }`}
                        >
                          <Star className="h-3 w-3" />
                          <span>Главная</span>
                        </button>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-zinc-500 hover:text-zinc-950 disabled:opacity-30 cursor-pointer"
                            aria-label="Сдвинуть влево"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, 1)}
                            disabled={idx === images.length - 1}
                            className="p-1 text-zinc-500 hover:text-zinc-950 disabled:opacity-30 cursor-pointer"
                            aria-label="Сдвинуть вправо"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePhoto(img.id)}
                            className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                            aria-label="Удалить фото"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="rounded-lg bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              {statusMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-violet-700 text-sm font-semibold text-white hover:bg-violet-800 disabled:bg-zinc-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>
              {saving
                ? 'Сохранение...'
                : editingId
                ? 'Сохранить изменения товара'
                : 'Опубликовать товар'}
            </span>
          </button>
        </form>

        {/* Seller Products List */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-zinc-950">
            Товары магазина ({products.length})
          </h2>

          {loading ? (
            <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
              Загрузка товаров...
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-8 text-center text-sm text-zinc-600">
              У вас пока нет добавленных товаров. Создайте первый товар слева и загрузите до 10 фотографий.
            </div>
          ) : (
            <div className="space-y-3">
              {products.map((prod) => (
                <article
                  key={prod.id}
                  className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4"
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F5F5F7]">
                    <ProductVisual
                      title={prod.title}
                      archetype={prod.archetype}
                      studioImage={prod.studioImage}
                      images={prod.images}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(prod.id)}
                      className="truncate text-left text-sm font-semibold text-zinc-950 hover:underline cursor-pointer"
                    >
                      {prod.title}
                    </button>
                    <div className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                      {formatMoney(prod.price, currency)} · Остаток: {prod.stockCount} · Фото:{' '}
                      {prod.images?.length || (prod.studioImage ? 1 : 0)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(prod)}
                      className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                    >
                      Изменить
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(prod.id)}
                      aria-label="Удалить товар"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-300 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
