import { PRODUCTS } from '../data/catalog';
import { Product, SearchFilters, SearchResponse } from '../types/shop';

const SYNONYM_CLUSTERS: string[][] = [
  [
    'компьютер',
    'комп',
    'пк',
    'pc',
    'desktop',
    'desktop computer',
    'системный блок',
    'системник',
    'неттоп',
    'рабочая станция',
    'kompyuter',
    'shaxsiy kompyuter',
    'tizim bloki',
    'комплектующие',
    'ssd',
    'оперативная память',
    'ram',
    'монитор',
    'клавиатура',
    'ноутбук',
  ],
  [
    'ноутбук',
    'ноут',
    'лэтпоп',
    'лептоп',
    'макбук',
    'ультрабук',
    'laptop',
    'notebook',
    'macbook',
    'ultrabook',
    'nordbook',
    'noutbuk',
  ],
  [
    'телефон',
    'смартфон',
    'айфон',
    'мобильный',
    'мобильник',
    'сотовый',
    'smartphone',
    'mobile phone',
    'phone',
    'iphone',
    'android',
    'telefon',
    'smartfon',
    'mobil telefon',
  ],
  [
    'наушники',
    'наушник',
    'гарнитура',
    'вкладыши',
    'headphones',
    'headset',
    'earbuds',
    'earphones',
    'airpods',
    'quloqchin',
    'quloqchinlar',
  ],
  [
    'одежда',
    'куртка',
    'ветровка',
    'пуховик',
    'худи',
    'толстовка',
    'кофта',
    'свитшот',
    'пальто',
    'футболка',
    'майка',
    'clothing',
    'apparel',
    'jacket',
    'hoodie',
    'coat',
    'tshirt',
    'kiyim',
    'kiyimlar',
    'kurtka',
  ],
  [
    'обувь',
    'кроссовки',
    'кросы',
    'кеды',
    'ботинки',
    'сапоги',
    'туфли',
    'shoes',
    'footwear',
    'sneakers',
    'boots',
    'poyabzal',
    'krossovka',
    'etik',
  ],
  [
    'часы',
    'наручные',
    'смарт-часы',
    'умные часы',
    'хронометр',
    'watch',
    'smartwatch',
    'watches',
    'soat',
  ],
  ['камера', 'фотоаппарат', 'беззеркальная', 'объектив', 'camera', 'kamera'],
  ['колонка', 'акустика', 'динамик', 'speaker', 'kalonka'],
  ['монитор', 'дисплей', 'экран', 'monitor', 'ekran'],
  ['клавиатура', 'клава', 'keyboard', 'klaviatura'],
  ['кресло', 'стул', 'офисное кресло', 'chair', 'kreslo'],
  ['кофеварка', 'кофемашина', 'кофе', 'эспрессо', 'espresso', 'coffee', 'qahva'],
  ['рюкзак', 'портфель', 'сумка', 'backpack', 'ryukzak', 'sumka'],
  ['чемодан', 'багаж', 'luggage', 'suitcase', 'chamadon'],
  ['лампа', 'светильник', 'освещение', 'lamp', 'chiroq'],
  ['планшет', 'айпад', 'tablet', 'ipad', 'planshet'],
];

const SUGGESTION_POOL = [
  'компьютер',
  'PC',
  'ноутбук',
  'laptop',
  'телефон',
  'smartphone',
  'наушники',
  'headphones',
  'часы',
  'кроссовки',
  'куртка',
  'одежда',
  'обувь',
  'монитор',
  'клавиатура',
  'SSD',
  'kompyuter',
  'telefon',
  'quloqchin',
  'noutbuk',
];

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[ʻʼ’'`]/g, '')
    .replace(/o['’`]?/g, (m) => m)
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;
  if (Math.abs(al - bl) > 2) return 3;

  const prev = Array.from({ length: bl + 1 }, (_, i) => i);
  const curr = new Array<number>(bl + 1);

  for (let i = 1; i <= al; i++) {
    curr[0] = i;
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= bl; j++) prev[j] = curr[j];
  }
  return prev[bl];
}

function isFuzzyMatch(word: string, target: string): boolean {
  if (word === target) return true;
  if (word.length <= 2) return target === word;
  if (target.includes(word) || word.includes(target)) return true;
  const maxDist = word.length >= 7 ? 2 : word.length >= 4 ? 1 : 0;
  if (maxDist === 0) return false;
  return levenshtein(word, target) <= maxDist;
}

function containsTerm(haystack: string, needle: string): boolean {
  if (!needle) return false;
  if (needle.length <= 2) {
    const words = haystack.split(/\s+/);
    return words.includes(needle);
  }
  if (haystack.includes(needle)) return true;
  // Check fuzzy word-level match for typo tolerance
  if (needle.length >= 4) {
    const words = haystack.split(/\s+/);
    for (const w of words) {
      if (w.length >= 4 && isFuzzyMatch(needle, w)) {
        return true;
      }
    }
  }
  return false;
}

function expandToken(token: string): { term: string; weight: number }[] {
  const results = new Map<string, number>();
  const add = (t: string, w: number) => {
    const norm = normalizeText(t);
    if (!norm) return;
    const prev = results.get(norm) ?? 0;
    if (w > prev) results.set(norm, w);
  };

  add(token, 1.0);

  // Russian / Uzbek suffix stem variants
  if (token.length >= 5) {
    add(token.slice(0, token.length - 1), 0.85);
    add(token.slice(0, token.length - 2), 0.78);
  }
  if (token.length >= 6 && token.endsWith('lar')) {
    add(token.slice(0, -3), 0.88);
  }

  for (const cluster of SYNONYM_CLUSTERS) {
    const matchedCluster = cluster.some((entry) => {
      const entryNorm = normalizeText(entry);
      return (
        entryNorm === token ||
        (token.length >= 3 && entryNorm.startsWith(token)) ||
        (entryNorm.length >= 3 && token.startsWith(entryNorm)) ||
        (token.length >= 4 && isFuzzyMatch(token, entryNorm))
      );
    });

    if (matchedCluster) {
      for (const syn of cluster) {
        add(syn, 0.75);
      }
    }
  }

  return Array.from(results.entries()).map(([term, weight]) => ({ term, weight }));
}

export function scoreProductMatch(product: Product, rawQuery: string): number {
  const q = normalizeText(rawQuery);
  if (!q) return 1;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;

  const titleNorm = normalizeText(product.title);
  const brandNorm = normalizeText(product.brand);
  const skuNorm = normalizeText(product.sku);
  const categoryNorm = normalizeText(product.categoryLabel);
  const shortNorm = normalizeText(product.shortDescription);
  const descNorm = normalizeText(product.description);
  const keywordsNorm = product.keywords.map(normalizeText).join(' ');
  const specsNorm = product.specs
    .map((s) => `${normalizeText(s.label)} ${normalizeText(s.value)}`)
    .join(' ');

  let totalScore = 0;

  for (const token of tokens) {
    const variants = expandToken(token);
    let tokenBest = 0;

    for (const { term, weight } of variants) {
      const directBoost = weight === 1.0 ? 1.5 : 1.0;
      if (containsTerm(titleNorm, term)) {
        tokenBest = Math.max(
          tokenBest,
          (titleNorm.startsWith(term) ? 16 : 12) * weight * directBoost
        );
      }
      if (containsTerm(skuNorm, term) || containsTerm(brandNorm, term)) {
        tokenBest = Math.max(tokenBest, 10 * weight * directBoost);
      }
      if (containsTerm(categoryNorm, term)) {
        tokenBest = Math.max(tokenBest, 9 * weight * directBoost);
      }
      if (containsTerm(keywordsNorm, term)) {
        tokenBest = Math.max(tokenBest, 8 * weight * directBoost);
      }
      if (containsTerm(shortNorm, term)) {
        tokenBest = Math.max(tokenBest, 4.5 * weight * directBoost);
      }
      if (containsTerm(specsNorm, term) || containsTerm(descNorm, term)) {
        tokenBest = Math.max(tokenBest, 3 * weight * directBoost);
      }
    }

    if (tokenBest === 0) {
      return 0;
    }
    totalScore += tokenBest;
  }

  // Exact full phrase boost
  if (titleNorm.includes(q)) {
    totalScore += 16;
  }

  return totalScore;
}

function findSimilarProducts(
  rawQuery: string,
  allProducts: Product[],
  limit = 6
): Product[] {
  const q = normalizeText(rawQuery);
  const tokens = q.split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    return allProducts.filter((p) => p.featured).slice(0, limit);
  }

  // Score by partial token match OR character overlap similarity
  const scored = allProducts
    .map((product) => {
      let sim = 0;
      const blob = normalizeText(
        `${product.title} ${product.brand} ${product.categoryLabel} ${product.keywords.join(' ')}`
      );
      const blobWords = blob.split(/\s+/);

      for (const t of tokens) {
        const prefix = t.slice(0, Math.min(3, t.length));
        if (prefix.length >= 2 && blob.includes(prefix)) {
          sim += 3;
        }
        for (const w of blobWords) {
          const dist = levenshtein(t, w);
          if (dist <= 2) sim += 4 - dist;
        }
      }
      if (product.featured) sim += 0.5;
      return { product, sim };
    })
    .sort((a, b) => b.sim - a.sim || b.product.rating - a.product.rating);

  return scored.slice(0, limit).map((s) => s.product);
}

export function searchCatalog(
  filters: SearchFilters,
  source: 'api' | 'local-fallback' = 'local-fallback',
  allProducts: Product[] = PRODUCTS,
  catalogMode: 'demo' | 'external-api' | 'database' = 'demo'
): SearchResponse {
  const visibleProducts = allProducts.filter(
    (p) => p.moderationStatus !== 'hidden'
  );

  const queryMatched = visibleProducts
    .map((product) => ({
      product,
      score: scoreProductMatch(product, filters.query),
    }))
    .filter((entry) => entry.score > 0);

  const categoryScoped =
    filters.category && filters.category !== 'all'
      ? queryMatched.filter((e) => e.product.category === filters.category)
      : queryMatched;

  const brandCounts = new Map<string, number>();
  let minBound = Infinity;
  let maxBound = 0;

  for (const { product } of categoryScoped) {
    brandCounts.set(product.brand, (brandCounts.get(product.brand) || 0) + 1);
    if (product.price < minBound) minBound = product.price;
    if (product.price > maxBound) maxBound = product.price;
  }

  if (minBound === Infinity) {
    minBound = 0;
    maxBound = 200000;
  }

  const availableBrands = Array.from(brandCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));

  const filtered = categoryScoped.filter(({ product }) => {
    if (filters.brands.length > 0 && !filters.brands.includes(product.brand)) {
      return false;
    }
    if (filters.minPrice !== undefined && product.price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== undefined && product.price > filters.maxPrice) {
      return false;
    }
    if (filters.minRating !== undefined && product.rating < filters.minRating) {
      return false;
    }
    if (filters.inStockOnly && !product.inStock) {
      return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    switch (filters.sort) {
      case 'price_asc':
        return a.product.price - b.product.price;
      case 'price_desc':
        return b.product.price - a.product.price;
      case 'rating_desc':
        return (
          b.product.rating - a.product.rating ||
          b.product.reviewCount - a.product.reviewCount
        );
      case 'reviews_desc':
        return (
          b.product.reviewCount - a.product.reviewCount ||
          b.product.rating - a.product.rating
        );
      case 'relevance':
      default:
        return (
          b.score - a.score ||
          (b.product.featured ? 1 : 0) - (a.product.featured ? 1 : 0) ||
          b.product.rating - a.product.rating
        );
    }
  });

  const items = filtered.map((e) => e.product);
  const similarItems =
    items.length === 0 ? findSimilarProducts(filters.query, visibleProducts, 6) : [];

  return {
    items,
    similarItems,
    total: items.length,
    availableBrands,
    priceBounds: { min: minBound, max: maxBound },
    source,
    catalogMode,
  };
}

export function getSearchSuggestions(
  query: string,
  limit = 6,
  allProducts: Product[] = PRODUCTS
): {
  products: Product[];
  queries: string[];
} {
  const q = normalizeText(query);
  const visible = allProducts.filter((p) => p.moderationStatus !== 'hidden');

  if (!q) {
    return {
      products: visible.filter((p) => p.featured).slice(0, 4),
      queries: ['компьютер', 'PC', 'ноутбук', 'телефон', 'наушники', 'kompyuter'],
    };
  }

  const matched = visible
    .map((p) => ({ product: p, score: scoreProductMatch(p, q) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.product);

  const queries = SUGGESTION_POOL.filter((t) => {
    const tn = normalizeText(t);
    return tn.includes(q) || q.includes(tn) || (q.length >= 4 && isFuzzyMatch(q, tn));
  }).slice(0, 5);

  return { products: matched, queries };
}
