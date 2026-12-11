import React, { useEffect, useState } from 'react';
import { Database, Eye, EyeOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { formatMoney } from '../i18n/translations';
import { catalogRepository } from '../services/catalogRepository';
import { AuthUser, CurrencyCode, Order, Product } from '../types/shop';

interface AdminDashboardViewProps {
  user: AuthUser;
  currency: CurrencyCode;
  onProductChanged: () => void;
  onRequestAdminAuth: () => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  user,
  currency,
  onProductChanged,
  onRequestAdminAuth,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<{
    totalProducts: number;
    sellerProducts: number;
    totalUsers: number;
    totalOrders: number;
    totalReviews: number;
    catalogMode: string;
    externalCatalogUrlConfigured: boolean;
    externalDatabaseConfigured: boolean;
  } | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [tab, setTab] = useState<'products' | 'orders' | 'users'>('products');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await catalogRepository.getAdminOverview();
      setStats(data.stats);
      setProducts(data.products);
      setOrders(data.orders);
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user.role === 'admin') {
      loadOverview();
    }
  }, [user]);

  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-violet-700/60" />
        <div className="mt-3 text-xs font-semibold uppercase tracking-wider text-violet-700">
          VEYORA Admin
        </div>
        <h1 className="mt-1 text-2xl font-bold text-zinc-950">
          Административная панель VEYORA
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Доступ разрешён только авторизованным администраторам.
        </p>
        <button
          type="button"
          onClick={onRequestAdminAuth}
          className="mt-6 h-11 rounded-lg bg-violet-700 px-6 text-sm font-semibold text-white hover:bg-violet-800 cursor-pointer"
        >
          Войти в панель администратора
        </button>
      </div>
    );
  }

  const toggleProductModeration = async (product: Product) => {
    const nextStatus =
      product.moderationStatus === 'hidden' ? 'approved' : 'hidden';
    const updated = await catalogRepository.adminUpdateProduct(product.id, {
      moderationStatus: nextStatus,
    });
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? updated : p))
    );
    onProductChanged();
  };

  const toggleProductStock = async (product: Product) => {
    const updated = await catalogRepository.adminUpdateProduct(product.id, {
      inStock: !product.inStock,
    });
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? updated : p))
    );
    onProductChanged();
  };

  const changeOrderStatus = async (orderId: string, status: string) => {
    const updated = await catalogRepository.adminUpdateOrder(orderId, status);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            VEYORA Admin
          </div>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Административная панель VEYORA
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Модерация каталога, управление заказами, пользователями и состоянием базы данных.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-300 px-4 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Обновить</span>
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {stats && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs text-zinc-500">Товаров в каталоге</div>
            <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
              {stats.totalProducts}
            </div>
            <div className="mt-1 text-xs text-zinc-500 tabular-nums">
              От продавцов: {stats.sellerProducts}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs text-zinc-500">Заказы и пользователи</div>
            <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
              {stats.totalOrders} / {stats.totalUsers}
            </div>
            <div className="mt-1 text-xs text-zinc-500 tabular-nums">
              Отзывов в базе: {stats.totalReviews}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Database className="h-3.5 w-3.5" />
              <span>Режим каталога</span>
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-zinc-950">
              {stats.catalogMode}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              Локальная БД: активна (JSON)
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs text-zinc-500">Внешние подключения</div>
            <div className="mt-1 text-xs text-zinc-700 space-y-1">
              <div>
                CATALOG_API_URL:{' '}
                <strong>
                  {stats.externalCatalogUrlConfigured ? 'Подключён' : 'Не задан'}
                </strong>
              </div>
              <div>
                DATABASE_URL:{' '}
                <strong>
                  {stats.externalDatabaseConfigured ? 'Подключена' : 'Не задана'}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-8 flex items-center gap-2 border-b border-zinc-200 pb-3">
        {[
          { id: 'products' as const, label: `Товары (${products.length})` },
          { id: 'orders' as const, label: `Заказы (${orders.length})` },
          { id: 'users' as const, label: `Пользователи (${users.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
              tab === item.id
                ? 'bg-violet-700 text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-zinc-500">Загрузка...</div>
      ) : tab === 'products' ? (
        <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
            <thead className="bg-zinc-50 text-xs font-semibold text-zinc-600">
              <tr>
                <th className="px-4 py-3">Товар</th>
                <th className="px-4 py-3">Категория</th>
                <th className="px-4 py-3">Цена</th>
                <th className="px-4 py-3">Источник</th>
                <th className="px-4 py-3">Наличие</th>
                <th className="px-4 py-3">Видимость</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-zinc-950">
                    {p.title}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{p.categoryLabel}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {formatMoney(p.price, currency)}
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {p.isDemoData ? 'Демо' : p.sellerName || 'Продавец'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleProductStock(p)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        p.inStock
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {p.inStock ? 'В наличии' : 'Нет'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleProductModeration(p)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                    >
                      {p.moderationStatus === 'hidden' ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Скрыт</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Активен</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'orders' ? (
        <div className="mt-6 space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
              Заказов пока нет.
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4"
              >
                <div>
                  <div className="font-mono text-sm font-bold text-zinc-950">
                    {ord.orderNumber} · {formatMoney(ord.total, currency)}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {ord.customer.name} · {ord.customer.city}, {ord.customer.address}
                  </div>
                </div>
                <select
                  value={ord.status}
                  onChange={(e) => changeOrderStatus(ord.id, e.target.value)}
                  className="h-9 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-900"
                >
                  <option value="Тестовый заказ оформлен (демо)">
                    Тестовый заказ оформлен (демо)
                  </option>
                  <option value="Подтверждён (демо)">Подтверждён (демо)</option>
                  <option value="Передан в доставку (демо)">
                    Передан в доставку (демо)
                  </option>
                  <option value="Доставлен (демо)">Доставлен (демо)</option>
                  <option value="Отменён (демо)">Отменён (демо)</option>
                </select>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
            <thead className="bg-zinc-50 text-xs font-semibold text-zinc-600">
              <tr>
                <th className="px-4 py-3">Имя</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Роль</th>
                <th className="px-4 py-3">Магазин</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                    Зарегистрированных пользователей пока нет.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-zinc-950">{u.name}</td>
                    <td className="px-4 py-3 text-zinc-600">{u.email}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-zinc-800">
                      {u.role}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {u.shopName || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
