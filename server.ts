import 'dotenv/config';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  CATEGORIES,
  INITIAL_DEMO_QUESTIONS,
  INITIAL_DEMO_REVIEWS,
  PRODUCTS,
  STANDARD_ANGLES,
} from './src/data/catalog.ts';
import { searchCatalog } from './src/services/searchEngine.ts';
import {
  AuthUser,
  CategoryId,
  Order,
  Product,
  ProductGalleryImage,
  ProductQuestion,
  Review,
  SortOption,
  UserRole,
} from './src/types/shop.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'anyshop-db.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  shopName?: string;
  phone?: string;
  city?: string;
  address?: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface DatabaseSchema {
  products: Product[];
  reviews: Review[];
  questions: ProductQuestion[];
  orders: Order[];
  users: StoredUser[];
  adminHash?: { hash: string; salt: string; email: string; name: string };
}

function loadDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = {
      products: PRODUCTS.map((p) => ({ ...p })),
      reviews: [...INITIAL_DEMO_REVIEWS],
      questions: [...INITIAL_DEMO_QUESTIONS],
      orders: [],
      users: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const existingIds = new Set((parsed.products || []).map((p) => p.id));
    const mergedProducts = [...(parsed.products || [])];
    // Ensure newly added base catalog items exist in persisted DB
    for (const seed of PRODUCTS) {
      if (!existingIds.has(seed.id)) {
        mergedProducts.push({ ...seed });
      } else {
        // Keep studioImage synced if missing on seed items
        const idx = mergedProducts.findIndex((p) => p.id === seed.id);
        if (idx >= 0 && mergedProducts[idx].isDemoData && !mergedProducts[idx].studioImage && seed.studioImage) {
          mergedProducts[idx] = { ...mergedProducts[idx], studioImage: seed.studioImage, keywords: seed.keywords };
        }
      }
    }
    return {
      products: mergedProducts,
      reviews: parsed.reviews || [...INITIAL_DEMO_REVIEWS],
      questions: parsed.questions || [...INITIAL_DEMO_QUESTIONS],
      orders: parsed.orders || [],
      users: parsed.users || [],
      adminHash: parsed.adminHash,
    };
  } catch {
    const fallback: DatabaseSchema = {
      products: PRODUCTS.map((p) => ({ ...p })),
      reviews: [...INITIAL_DEMO_REVIEWS],
      questions: [...INITIAL_DEMO_QUESTIONS],
      orders: [],
      users: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

const db: DatabaseSchema = loadDatabase();

function saveDatabase() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

// Security helpers
function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signToken(payload: { sub: string; role: UserRole; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { sub: string; role: UserRole; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub: string;
      role: UserRole;
      exp: number;
    };
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function toPublicUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    shopName: u.shopName,
    phone: u.phone,
    city: u.city,
    address: u.address,
    createdAt: u.createdAt,
  };
}

function isSafeGalleryUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 2_200_000) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeGalleryImages(input: unknown): ProductGalleryImage[] {
  if (!Array.isArray(input)) return [];
  const valid: ProductGalleryImage[] = [];
  for (const raw of input.slice(0, 10)) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!isSafeGalleryUrl(url)) continue;
    const angle =
      item.angle === 'front' ||
      item.angle === 'back' ||
      item.angle === 'side' ||
      item.angle === 'closeup' ||
      item.angle === 'extra'
        ? item.angle
        : 'extra';
    valid.push({
      id: typeof item.id === 'string' && item.id ? item.id : `img-${Date.now()}-${valid.length}`,
      url,
      angle,
      label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : 'Фото товара',
      caption: typeof item.caption === 'string' ? item.caption.trim() : undefined,
      isPrimary: Boolean(item.isPrimary),
      source: 'seller-upload',
    });
  }
  if (valid.length > 0 && !valid.some((img) => img.isPrimary)) {
    valid[0].isPrimary = true;
  }
  return valid;
}

async function fetchCatalogProducts(): Promise<{
  products: Product[];
  mode: 'demo' | 'external-api' | 'database';
}> {
  const externalUrl = process.env.CATALOG_API_URL?.trim();
  if (externalUrl) {
    try {
      const parsed = new URL(externalUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const headers: Record<string, string> = {};
        if (process.env.CATALOG_API_TOKEN) {
          headers.Authorization = `Bearer ${process.env.CATALOG_API_TOKEN}`;
        }
        const resp = await fetch(parsed.toString(), { headers });
        if (resp.ok) {
          const data = (await resp.json()) as { products?: Product[]; items?: Product[] } | Product[];
          const list = Array.isArray(data)
            ? data
            : Array.isArray(data.products)
            ? data.products
            : Array.isArray(data.items)
            ? data.items
            : [];
          if (list.length > 0) {
            return {
              products: [...list.map((p) => ({ ...p, isDemoData: false })), ...db.products.filter((p) => !p.isDemoData)],
              mode: 'external-api',
            };
          }
        }
      }
    } catch {
      // Fallback gracefully to persisted DB catalog
    }
  }
  const hasRealSellerItems = db.products.some((p) => !p.isDemoData);
  return {
    products: db.products,
    mode: hasRealSellerItems ? 'database' : 'demo',
  };
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
}

function authenticateRequest(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Требуется авторизация' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Сессия истекла или недействительна' });
    return;
  }
  if (payload.sub === 'env-admin' && payload.role === 'admin') {
    req.authUser = {
      id: 'env-admin',
      name: 'Администратор ANYSHOP',
      email: 'admin@anyshop.local',
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    next();
    return;
  }
  if (payload.sub === 'claimed-admin' && db.adminHash && payload.role === 'admin') {
    req.authUser = {
      id: 'claimed-admin',
      name: db.adminHash.name,
      email: db.adminHash.email,
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    next();
    return;
  }
  const found = db.users.find((u) => u.id === payload.sub);
  if (!found) {
    res.status(401).json({ error: 'Пользователь не найден' });
    return;
  }
  req.authUser = toPublicUser(found);
  next();
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const payload = verifyToken(header.slice('Bearer '.length).trim());
    if (payload) {
      if (payload.sub === 'env-admin' || payload.sub === 'claimed-admin') {
        req.authUser = {
          id: payload.sub,
          name: 'Администратор ANYSHOP',
          email: db.adminHash?.email || 'admin@anyshop.local',
          role: 'admin',
          createdAt: new Date().toISOString(),
        };
      } else {
        const found = db.users.find((u) => u.id === payload.sub);
        if (found) req.authUser = toPublicUser(found);
      }
    }
  }
  next();
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', async (_req, res) => {
    const { products, mode } = await fetchCatalogProducts();
    res.json({
      status: 'ok',
      service: 'anyshop-catalog-api',
      database: 'file-persisted-json',
      catalogMode: mode,
      externalCatalogConfigured: Boolean(process.env.CATALOG_API_URL),
      externalDatabaseConfigured: Boolean(process.env.DATABASE_URL),
      totalProducts: products.length,
      totalUsers: db.users.length,
      totalOrders: db.orders.length,
      timestamp: new Date().toISOString(),
    });
  });

  // --- AUTH ROUTES ---
  app.get('/api/auth/admin-status', (_req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const claimed = envConfigured || Boolean(db.adminHash);
    res.json({
      claimed,
      mode: envConfigured ? 'env-passcode' : db.adminHash ? 'claimed-password' : 'unclaimed',
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass || db.adminHash) {
      res.status(409).json({ error: 'Администратор уже настроен. Используйте вход.' });
      return;
    }
    const { name, email, password } = req.body ?? {};
    if (
      typeof password !== 'string' ||
      password.length < 6 ||
      typeof email !== 'string' ||
      !email.includes('@')
    ) {
      res.status(400).json({ error: 'Укажите корректный email и пароль (минимум 6 символов).' });
      return;
    }
    const { hash, salt } = hashPassword(password);
    db.adminHash = {
      hash,
      salt,
      email: email.trim().toLowerCase(),
      name: typeof name === 'string' && name.trim() ? name.trim() : 'Администратор',
    };
    saveDatabase();

    const token = signToken({
      sub: 'claimed-admin',
      role: 'admin',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      token,
      user: {
        id: 'claimed-admin',
        name: db.adminHash.name,
        email: db.adminHash.email,
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
    });
  });

  app.post('/api/auth/admin-login', (req, res) => {
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Введите пароль администратора.' });
      return;
    }
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPass);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Неверный пароль администратора.' });
        return;
      }
      const token = signToken({
        sub: 'env-admin',
        role: 'admin',
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      });
      res.json({
        token,
        user: {
          id: 'env-admin',
          name: 'Администратор ANYSHOP',
          email: 'admin@anyshop.local',
          role: 'admin',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    if (!db.adminHash) {
      res.status(400).json({ error: 'Пароль администратора ещё не задан.' });
      return;
    }

    if (!verifyPassword(password, db.adminHash.hash, db.adminHash.salt)) {
      res.status(401).json({ error: 'Неверный пароль администратора.' });
      return;
    }

    const token = signToken({
      sub: 'claimed-admin',
      role: 'admin',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    res.json({
      token,
      user: {
        id: 'claimed-admin',
        name: db.adminHash.name,
        email: db.adminHash.email,
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role, shopName, phone, city, address } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      res.status(400).json({ error: 'Заполните имя, корректный email и пароль (от 6 символов).' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован.' });
      return;
    }

    const assignedRole: UserRole = role === 'seller' ? 'seller' : 'buyer';
    const { hash, salt } = hashPassword(password);
    const newUser: StoredUser = {
      id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name: name.trim(),
      email: normalizedEmail,
      role: assignedRole,
      shopName:
        assignedRole === 'seller'
          ? typeof shopName === 'string' && shopName.trim()
            ? shopName.trim()
            : `${name.trim()} Store`
          : undefined,
      phone: typeof phone === 'string' ? phone.trim() : '',
      city: typeof city === 'string' ? city.trim() : 'Москва',
      address: typeof address === 'string' ? address.trim() : '',
      passwordHash: hash,
      salt,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    saveDatabase();

    const token = signToken({
      sub: newUser.id,
      role: newUser.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ token, user: toPublicUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Введите email и пароль.' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const found = db.users.find((u) => u.email === normalizedEmail);
    if (!found || !verifyPassword(password, found.passwordHash, found.salt)) {
      res.status(401).json({ error: 'Неверный email или пароль.' });
      return;
    }
    const token = signToken({
      sub: found.id,
      role: found.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ token, user: toPublicUser(found) });
  });

  app.get('/api/auth/me', authenticateRequest, (req: AuthedRequest, res) => {
    res.json({ user: req.authUser });
  });

  app.patch('/api/auth/profile', authenticateRequest, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const found = db.users.find((u) => u.id === user.id);
    if (!found) {
      res.status(404).json({ error: 'Профиль не найден' });
      return;
    }
    const { name, phone, city, address, shopName } = req.body ?? {};
    if (typeof name === 'string' && name.trim().length >= 2) found.name = name.trim();
    if (typeof phone === 'string') found.phone = phone.trim();
    if (typeof city === 'string') found.city = city.trim();
    if (typeof address === 'string') found.address = address.trim();
    if (found.role === 'seller' && typeof shopName === 'string' && shopName.trim()) {
      found.shopName = shopName.trim();
    }
    saveDatabase();
    res.json({ user: toPublicUser(found) });
  });

  // --- PUBLIC CATALOG ROUTES ---
  app.get('/api/categories', async (_req, res) => {
    const { products } = await fetchCatalogProducts();
    const visible = products.filter((p) => p.moderationStatus !== 'hidden');
    const withCounts = CATEGORIES.map((cat) => ({
      ...cat,
      count: visible.filter((p) => p.category === cat.id).length,
    }));
    res.json({ categories: withCounts });
  });

  app.get('/api/products', async (req, res) => {
    const { products, mode } = await fetchCatalogProducts();
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const category =
      typeof req.query.category === 'string'
        ? (req.query.category as CategoryId | 'all')
        : 'all';
    const brandsParam = typeof req.query.brands === 'string' ? req.query.brands : '';
    const brands = brandsParam
      ? brandsParam
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean)
      : [];
    const minPrice =
      typeof req.query.minPrice === 'string' && req.query.minPrice !== ''
        ? Number(req.query.minPrice)
        : undefined;
    const maxPrice =
      typeof req.query.maxPrice === 'string' && req.query.maxPrice !== ''
        ? Number(req.query.maxPrice)
        : undefined;
    const minRating =
      typeof req.query.minRating === 'string' && req.query.minRating !== ''
        ? Number(req.query.minRating)
        : undefined;
    const inStockOnly = req.query.inStock === 'true';
    const sort =
      typeof req.query.sort === 'string'
        ? (req.query.sort as SortOption)
        : 'relevance';

    const result = searchCatalog(
      {
        query,
        category,
        brands,
        minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
        maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
        minRating: Number.isFinite(minRating) ? minRating : undefined,
        inStockOnly,
        sort,
      },
      'api',
      products,
      mode
    );

    res.json(result);
  });

  app.get('/api/products/:id', async (req, res) => {
    const { products } = await fetchCatalogProducts();
    const product = products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }
    const reviews = db.reviews.filter((r) => r.productId === product.id);
    const questions = db.questions.filter((q) => q.productId === product.id);
    res.json({ product, reviews, questions });
  });

  app.get('/api/products/:id/reviews', (req, res) => {
    const reviews = db.reviews.filter((r) => r.productId === req.params.id);
    res.json({ reviews });
  });

  app.post('/api/products/:id/reviews', async (req, res) => {
    const { products } = await fetchCatalogProducts();
    const product = products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }

    const { author, rating, pros, cons, comment } = req.body ?? {};
    const numRating = Number(rating);
    if (
      typeof author !== 'string' ||
      author.trim().length < 2 ||
      !Number.isFinite(numRating) ||
      numRating < 1 ||
      numRating > 5 ||
      typeof comment !== 'string' ||
      comment.trim().length < 5
    ) {
      res.status(400).json({ error: 'Заполните имя, оценку (1–5) и текст отзыва.' });
      return;
    }

    const newReview: Review = {
      id: `user-rev-${Date.now()}`,
      productId: product.id,
      author: author.trim(),
      rating: Math.round(numRating),
      createdAt: new Date().toISOString().slice(0, 10),
      pros: typeof pros === 'string' && pros.trim() ? pros.trim() : 'Не указаны',
      cons: typeof cons === 'string' && cons.trim() ? cons.trim() : 'Не указаны',
      comment: comment.trim(),
      helpfulCount: 0,
      isDemo: false,
      verifiedPurchase: true,
    };

    db.reviews.unshift(newReview);
    saveDatabase();
    res.status(201).json({ review: newReview });
  });

  app.post('/api/products/:id/questions', async (req, res) => {
    const { products } = await fetchCatalogProducts();
    const product = products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }

    const { author, question } = req.body ?? {};
    if (
      typeof author !== 'string' ||
      author.trim().length < 2 ||
      typeof question !== 'string' ||
      question.trim().length < 5
    ) {
      res.status(400).json({ error: 'Укажите имя и текст вопроса (минимум 5 символов).' });
      return;
    }

    const newQuestion: ProductQuestion = {
      id: `user-q-${Date.now()}`,
      productId: product.id,
      author: author.trim(),
      question: question.trim(),
      answer:
        'Вопрос сохранён в базе данных магазина. Продавец или поддержка ответят в ближайшее время.',
      createdAt: new Date().toISOString().slice(0, 10),
      isDemo: false,
    };

    db.questions.unshift(newQuestion);
    saveDatabase();
    res.status(201).json({ question: newQuestion });
  });

  // --- ORDERS ROUTES ---
  app.post('/api/orders', optionalAuth, (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Корзина пуста' });
      return;
    }
    const orderNumber = `ANY-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      userId: req.authUser?.id,
      createdAt: new Date().toISOString(),
      status: 'Тестовый заказ оформлен (демо)',
      deliveryMethod: body.deliveryMethod || 'courier',
      paymentMethod: body.paymentMethod || 'card_demo',
      customer: body.customer,
      items: body.items,
      subtotal: Number(body.subtotal) || 0,
      discount: Number(body.discount) || 0,
      deliveryFee: Number(body.deliveryFee) || 0,
      total: Number(body.total) || 0,
      isDemoOrder: true,
    };
    db.orders.unshift(newOrder);
    saveDatabase();
    res.status(201).json(newOrder);
  });

  app.get('/api/orders/my', authenticateRequest, (req: AuthedRequest, res) => {
    const myOrders = db.orders.filter((o) => o.userId === req.authUser!.id);
    res.json({ orders: myOrders });
  });

  // --- SELLER CABINET ROUTES ---
  app.get('/api/seller/products', authenticateRequest, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'seller' && user.role !== 'admin') {
      res.status(403).json({ error: 'Доступно только для продавцов и администраторов' });
      return;
    }
    const mine =
      user.role === 'admin'
        ? db.products
        : db.products.filter((p) => p.sellerId === user.id);
    res.json({ products: mine });
  });

  app.post('/api/seller/products', authenticateRequest, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'seller' && user.role !== 'admin') {
      res.status(403).json({ error: 'Только продавцы могут добавлять товары' });
      return;
    }
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const brand = typeof body.brand === 'string' ? body.brand.trim() : '';
    const price = Number(body.price);
    const category = body.category as CategoryId;
    const categoryMeta = CATEGORIES.find((c) => c.id === category);

    if (title.length < 3 || brand.length < 2 || !Number.isFinite(price) || price <= 0 || !categoryMeta) {
      res.status(400).json({ error: 'Укажите название, бренд, категорию и корректную цену.' });
      return;
    }

    const gallery = sanitizeGalleryImages(body.images);
    const primary = gallery.find((g) => g.isPrimary) || gallery[0];

    const newProduct: Product = {
      id: `seller-prod-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      sku:
        typeof body.sku === 'string' && body.sku.trim()
          ? body.sku.trim()
          : `SLR-${Math.floor(1000 + Math.random() * 9000)}`,
      title,
      brand,
      category,
      categoryLabel: categoryMeta.label,
      price: Math.round(price),
      oldPrice:
        Number(body.oldPrice) > price ? Math.round(Number(body.oldPrice)) : undefined,
      rating: 5.0,
      reviewCount: 0,
      inStock: body.inStock !== false,
      stockCount: Math.max(0, Number(body.stockCount) || 10),
      shortDescription:
        typeof body.shortDescription === 'string' && body.shortDescription.trim()
          ? body.shortDescription.trim()
          : title,
      description:
        typeof body.description === 'string' && body.description.trim()
          ? body.description.trim()
          : title,
      keywords: Array.isArray(body.keywords)
        ? body.keywords.map((k: unknown) => String(k).trim()).filter(Boolean)
        : typeof body.keywords === 'string'
        ? body.keywords
            .split(',')
            .map((k: string) => k.trim())
            .filter(Boolean)
        : [title.toLowerCase(), brand.toLowerCase(), categoryMeta.label.toLowerCase()],
      archetype:
        category === 'computers'
          ? 'desktop'
          : category === 'audio'
          ? 'headphones'
          : category === 'watches'
          ? 'watch'
          : category === 'shoes'
          ? 'sneakers'
          : category === 'clothing'
          ? 'jacket'
          : category === 'home'
          ? 'chair'
          : category === 'accessories'
          ? 'backpack'
          : 'smartphone',
      studioImage: primary?.url,
      images: gallery,
      colors: [{ id: 'default', name: 'Стандарт', hex: '#27272A', secondaryHex: '#71717A' }],
      specs: Array.isArray(body.specs) && body.specs.length > 0
        ? body.specs
        : [{ label: 'Продавец', value: user.shopName || user.name }],
      angles: STANDARD_ANGLES,
      sellerId: user.id,
      sellerName: user.shopName || user.name,
      moderationStatus: 'approved',
      isDemoData: false,
    };

    db.products.unshift(newProduct);
    saveDatabase();
    res.status(201).json({ product: newProduct });
  });

  app.patch('/api/seller/products/:id', authenticateRequest, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }
    const existing = db.products[idx];
    if (user.role !== 'admin' && existing.sellerId !== user.id) {
      res.status(403).json({ error: 'Нет прав на редактирование этого товара' });
      return;
    }

    const body = req.body ?? {};
    if (typeof body.title === 'string' && body.title.trim().length >= 3) {
      existing.title = body.title.trim();
    }
    if (typeof body.brand === 'string' && body.brand.trim().length >= 2) {
      existing.brand = body.brand.trim();
    }
    if (body.price !== undefined && Number(body.price) > 0) {
      existing.price = Math.round(Number(body.price));
    }
    if (typeof body.shortDescription === 'string') {
      existing.shortDescription = body.shortDescription.trim();
    }
    if (typeof body.description === 'string') {
      existing.description = body.description.trim();
    }
    if (body.stockCount !== undefined) {
      existing.stockCount = Math.max(0, Number(body.stockCount));
    }
    if (typeof body.inStock === 'boolean') {
      existing.inStock = body.inStock;
    }
    if (Array.isArray(body.images)) {
      const sanitized = sanitizeGalleryImages(body.images);
      existing.images = sanitized;
      const primary = sanitized.find((g) => g.isPrimary) || sanitized[0];
      if (primary) {
        existing.studioImage = primary.url;
      }
    }

    db.products[idx] = existing;
    saveDatabase();
    res.json({ product: existing });
  });

  app.delete('/api/seller/products/:id', authenticateRequest, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }
    const existing = db.products[idx];
    if (user.role !== 'admin' && existing.sellerId !== user.id) {
      res.status(403).json({ error: 'Нет прав на удаление этого товара' });
      return;
    }
    db.products.splice(idx, 1);
    saveDatabase();
    res.json({ deleted: true });
  });

  // --- ADMIN PANEL ROUTES ---
  app.get('/api/admin/overview', authenticateRequest, async (req: AuthedRequest, res) => {
    if (req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Требуются права администратора' });
      return;
    }
    const { products, mode } = await fetchCatalogProducts();
    res.json({
      stats: {
        totalProducts: products.length,
        sellerProducts: db.products.filter((p) => !p.isDemoData).length,
        totalUsers: db.users.length,
        totalOrders: db.orders.length,
        totalReviews: db.reviews.length,
        catalogMode: mode,
        externalCatalogUrlConfigured: Boolean(process.env.CATALOG_API_URL),
        externalDatabaseConfigured: Boolean(process.env.DATABASE_URL),
      },
      products: db.products,
      orders: db.orders,
      users: db.users.map(toPublicUser),
    });
  });

  app.patch('/api/admin/products/:id', authenticateRequest, (req: AuthedRequest, res) => {
    if (req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Требуются права администратора' });
      return;
    }
    const prod = db.products.find((p) => p.id === req.params.id);
    if (!prod) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }
    const { moderationStatus, inStock } = req.body ?? {};
    if (moderationStatus === 'approved' || moderationStatus === 'hidden') {
      prod.moderationStatus = moderationStatus;
    }
    if (typeof inStock === 'boolean') {
      prod.inStock = inStock;
    }
    saveDatabase();
    res.json({ product: prod });
  });

  app.patch('/api/admin/orders/:id', authenticateRequest, (req: AuthedRequest, res) => {
    if (req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Требуются права администратора' });
      return;
    }
    const ord = db.orders.find((o) => o.id === req.params.id);
    if (!ord) {
      res.status(404).json({ error: 'Заказ не найден' });
      return;
    }
    const { status } = req.body ?? {};
    if (typeof status === 'string' && status.trim()) {
      ord.status = status.trim();
      saveDatabase();
    }
    res.json({ order: ord });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ANYSHOP server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
