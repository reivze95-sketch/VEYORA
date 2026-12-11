import { CategoryId, CurrencyCode, LanguageCode } from '../types/shop';

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; label: string; rateFromRub: number; decimals: number }
> = {
  RUB: { symbol: '₽', label: 'RUB (₽)', rateFromRub: 1, decimals: 0 },
  USD: { symbol: '$', label: 'USD ($)', rateFromRub: 0.011, decimals: 2 },
  UZS: { symbol: "so'm", label: "UZS (so'm)", rateFromRub: 140, decimals: 0 },
};

export function formatMoney(amountRub: number, currency: CurrencyCode = 'RUB'): string {
  const cfg = CURRENCY_CONFIG[currency];
  const converted = amountRub * cfg.rateFromRub;
  if (currency === 'USD') {
    return (
      '$' +
      new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(Math.round(converted))
    );
  }
  if (currency === 'UZS') {
    return (
      new Intl.NumberFormat('ru-RU', {
        maximumFractionDigits: 0,
      }).format(Math.round(converted / 100) * 100) + " so'm"
    );
  }
  return new Intl.NumberFormat('ru-RU').format(Math.round(converted)) + ' ₽';
}

export const CATEGORY_LABELS_I18N: Record<LanguageCode, Record<CategoryId | 'all', string>> = {
  ru: {
    all: 'Все товары',
    electronics: 'Электроника',
    computers: 'Компьютеры',
    audio: 'Аудио',
    watches: 'Часы',
    shoes: 'Обувь',
    clothing: 'Одежда',
    home: 'Дом и офис',
    accessories: 'Аксессуары',
  },
  en: {
    all: 'All Products',
    electronics: 'Electronics',
    computers: 'Computers',
    audio: 'Audio',
    watches: 'Watches',
    shoes: 'Footwear',
    clothing: 'Clothing',
    home: 'Home & Office',
    accessories: 'Accessories',
  },
  uz: {
    all: 'Barcha mahsulotlar',
    electronics: 'Elektronika',
    computers: 'Kompyuterlar',
    audio: 'Audio',
    watches: 'Soatlar',
    shoes: 'Poyabzal',
    clothing: 'Kiyimlar',
    home: 'Uy va ofis',
    accessories: 'Aksessuarlar',
  },
};

export const UI_TEXT: Record<
  LanguageCode,
  {
    brandSlogan: string;
    navCatalog: string;
    navFavorites: string;
    navHistory: string;
    navAccount: string;
    navSeller: string;
    navAdmin: string;
    cartButton: string;
    searchPlaceholder: string;
    searchButton: string;
    heroTag: string;
    heroTitle: string;
    heroSubtitle: string;
    heroBrowse: string;
    heroElectronics: string;
    heroPopular: string;
    foundItems: string;
    searching: string;
    filters: string;
    resetFilters: string;
    noResultsTitle: string;
    noResultsDesc: string;
    similarHeading: string;
    showAllCatalog: string;
    addToCart: string;
    inCart: string;
    buyNow: string;
    backToCatalog: string;
    specsTitle: string;
    descTitle: string;
    reviewsTab: string;
    qaTab: string;
    signIn: string;
    signOut: string;
    demoNote: string;
    tabTitleHome: string;
  }
> = {
  ru: {
    brandSlogan: 'Всё, что нужно — в одном месте',
    navCatalog: 'Каталог',
    navFavorites: 'Избранное',
    navHistory: 'История',
    navAccount: 'Кабинет',
    navSeller: 'Продавец',
    navAdmin: 'Админ',
    cartButton: 'Корзина',
    searchPlaceholder: 'Найти товар в VEYORA: компьютер, PC, телефон, ноутбук, кроссовки...',
    searchButton: 'Найти',
    heroTag: 'VEYORA · Международный маркетплейс',
    heroTitle: 'Всё, что нужно — в одном месте',
    heroSubtitle:
      'Компьютеры, системные блоки, ноутбуки, смартфоны, наушники, одежда и обувь в едином пространстве VEYORA. Умный поиск на русском, английском и узбекском языках с учётом опечаток и синонимов.',
    heroBrowse: 'Смотреть каталог',
    heroElectronics: 'Компьютеры',
    heroPopular: 'Быстрый поиск по популярным запросам:',
    foundItems: 'Найдено товаров:',
    searching: 'Поиск товаров...',
    filters: 'Фильтры',
    resetFilters: 'Сбросить фильтры',
    noResultsTitle: 'По вашему запросу точных совпадений не найдено',
    noResultsDesc: 'Попробуйте изменить формулировку или посмотрите похожие товары ниже.',
    similarHeading: 'Похожие и рекомендуемые товары',
    showAllCatalog: 'Показать весь каталог',
    addToCart: 'Добавить в корзину',
    inCart: 'В корзине',
    buyNow: 'Купить сейчас',
    backToCatalog: 'Назад в каталог',
    specsTitle: 'Характеристики',
    descTitle: 'Описание товара',
    reviewsTab: 'Отзывы',
    qaTab: 'Вопросы и ответы',
    signIn: 'Войти',
    signOut: 'Выйти',
    demoNote: 'VEYORA · Демо-каталог и локальная база данных. Для живых платежей требуется подключение эквайринга.',
    tabTitleHome: 'VEYORA — Всё, что нужно — в одном месте',
  },
  en: {
    brandSlogan: 'Everything you need — in one place',
    navCatalog: 'Catalog',
    navFavorites: 'Favorites',
    navHistory: 'History',
    navAccount: 'Account',
    navSeller: 'Seller',
    navAdmin: 'Admin',
    cartButton: 'Cart',
    searchPlaceholder: 'Search VEYORA in English, Russian, or Uzbek: computer, PC, laptop, smartphone...',
    searchButton: 'Search',
    heroTag: 'VEYORA · International Marketplace',
    heroTitle: 'Everything you need — in one place',
    heroSubtitle:
      'Desktop computers, laptops, smartphones, headphones, watches, apparel, and footwear across VEYORA. Smart multilingual search with typo tolerance and synonyms.',
    heroBrowse: 'Browse Catalog',
    heroElectronics: 'Computers',
    heroPopular: 'Quick search shortcuts:',
    foundItems: 'Products found:',
    searching: 'Searching catalog...',
    filters: 'Filters',
    resetFilters: 'Reset filters',
    noResultsTitle: 'No exact matches found for your query',
    noResultsDesc: 'Try a different keyword or explore similar items from the catalog below.',
    similarHeading: 'Similar & recommended products',
    showAllCatalog: 'Show all products',
    addToCart: 'Add to cart',
    inCart: 'Added',
    buyNow: 'Buy now',
    backToCatalog: 'Back to catalog',
    specsTitle: 'Specifications',
    descTitle: 'Description',
    reviewsTab: 'Reviews',
    qaTab: 'Q&A',
    signIn: 'Sign in',
    signOut: 'Sign out',
    demoNote: 'VEYORA · Demo catalog & persistent local DB. Connect payment & shipping providers for live checkout.',
    tabTitleHome: 'VEYORA — Everything you need in one place',
  },
  uz: {
    brandSlogan: 'Kerakli hamma narsa — bir joyda',
    navCatalog: 'Katalog',
    navFavorites: 'Saralangan',
    navHistory: 'Tarix',
    navAccount: 'Kabinet',
    navSeller: 'Sotuvchi',
    navAdmin: 'Admin',
    cartButton: 'Savat',
    searchPlaceholder: 'VEYORA boʻylab qidiring: kompyuter, noutbuk, telefon, quloqchin...',
    searchButton: 'Qidirish',
    heroTag: 'VEYORA · Xalqaro marketpleys',
    heroTitle: 'Kerakli hamma narsa — bir joyda',
    heroSubtitle:
      'Kompyuterlar, tizim bloklari, noutbuklar, smartfonlar, quloqchinlar, kiyim va poyabzallar VEYORA platformasida. Rus, ingliz va oʻzbek tillarida aqlli qidiruv.',
    heroBrowse: 'Katalogni koʻrish',
    heroElectronics: 'Kompyuterlar',
    heroPopular: 'Ommabop qidiruv soʻrovlari:',
    foundItems: 'Topilgan mahsulotlar:',
    searching: 'Qidirilmoqda...',
    filters: 'Filtrlar',
    resetFilters: 'Filtrlarni tozalash',
    noResultsTitle: 'Soʻrovingiz boʻyicha aniq natija topilmadi',
    noResultsDesc: 'Boshqa soʻz kiriting yoki quyidagi oʻxshash mahsulotlarni koʻring.',
    similarHeading: 'Oʻxshash va tavsiya etilgan mahsulotlar',
    showAllCatalog: 'Barcha mahsulotlarni koʻrish',
    addToCart: 'Savatga qoʻshish',
    inCart: 'Savatda',
    buyNow: 'Hozir sotib olish',
    backToCatalog: 'Katalogga qaytish',
    specsTitle: 'Texnik xususiyatlar',
    descTitle: 'Mahsulot tavsifi',
    reviewsTab: 'Sharhlar',
    qaTab: 'Savol-javoblar',
    signIn: 'Kirish',
    signOut: 'Chiqish',
    demoNote: 'VEYORA · Demo katalog va lokal maʼlumotlar bazasi. Haqiqiy toʻlovlar uchun toʻlov tizimi ulanishi kerak.',
    tabTitleHome: 'VEYORA — Kerakli hamma narsa bir joyda',
  },
};
