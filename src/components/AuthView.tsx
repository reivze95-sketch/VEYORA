import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, Store, User } from 'lucide-react';
import { catalogRepository } from '../services/catalogRepository';
import { AuthUser } from '../types/shop';
import { VeyoraLogo } from './VeyoraLogo';

interface AuthViewProps {
  onSuccess: (user: AuthUser, token: string) => void;
  initialMode?: 'login' | 'register' | 'admin';
}

export const AuthView: React.FC<AuthViewProps> = ({
  onSuccess,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'admin'>(initialMode);
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer');
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [adminClaimed, setAdminClaimed] = useState<boolean | null>(null);
  const [adminMode, setAdminMode] = useState<string>('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (mode === 'admin') {
      catalogRepository
        .getAdminStatus()
        .then((res) => {
          setAdminClaimed(res.claimed);
          setAdminMode(res.mode);
        })
        .catch(() => setAdminClaimed(true));
    }
  }, [mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await catalogRepository.login({ email, password });
        onSuccess(res.user, res.token);
      } else if (mode === 'register') {
        const res = await catalogRepository.register({
          name,
          email,
          password,
          role,
          shopName: role === 'seller' ? shopName : undefined,
        });
        onSuccess(res.user, res.token);
      } else {
        if (adminClaimed === false) {
          const res = await catalogRepository.claimAdmin({
            name: name || 'Администратор',
            email,
            password,
          });
          onSuccess(res.user, res.token);
        } else {
          const res = await catalogRepository.adminLogin(password);
          onSuccess(res.user, res.token);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Произошла ошибка');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <VeyoraLogo size="md" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-700">
            VEYORA ID
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          {mode === 'login'
            ? 'Вход в VEYORA'
            : mode === 'register'
            ? 'Регистрация в VEYORA'
            : 'Панель администратора VEYORA'}
        </h1>
        <p className="mt-1.5 text-sm text-zinc-500">
          Покупатели, продавцы и администраторы с защищённой серверной проверкой.
        </p>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('login');
            }}
            className={`rounded-md py-2 transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-zinc-950 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('register');
            }}
            className={`rounded-md py-2 transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-zinc-950 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Регистрация
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('admin');
            }}
            className={`rounded-md py-2 transition-colors cursor-pointer ${
              mode === 'admin'
                ? 'bg-white text-zinc-950 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Админ
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Тип аккаунта
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-semibold cursor-pointer ${
                      role === 'buyer'
                        ? 'border-violet-700 bg-violet-700 text-white'
                        : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Покупатель</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('seller')}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-semibold cursor-pointer ${
                      role === 'seller'
                        ? 'border-violet-700 bg-violet-700 text-white'
                        : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <Store className="h-3.5 w-3.5" />
                    <span>Продавец</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Имя и фамилия
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Например, Алексей Смирнов"
                  className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>

              {role === 'seller' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    Название магазина
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Например, TechStore Official"
                    className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              )}
            </>
          )}

          {mode === 'admin' && adminClaimed === false && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs text-zinc-700">
              <div className="flex items-center gap-2 font-semibold text-zinc-950">
                <ShieldCheck className="h-4 w-4" />
                <span>Первичная настройка администратора</span>
              </div>
              <p className="mt-1">
                Пароль администратора ещё не задан. Создайте его сейчас (сохранится на сервере в хэшированном виде).
              </p>
            </div>
          )}

          {mode === 'admin' && adminClaimed === false && (
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Имя администратора
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Администратор VEYORA"
                className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-violet-700 focus:outline-none"
              />
            </div>
          )}

          {(mode !== 'admin' || adminClaimed === false) && (
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Электронная почта
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-700">
              {mode === 'admin' && adminMode === 'env-passcode'
                ? 'Код доступа администратора (ADMIN_PASSCODE)'
                : 'Пароль (минимум 6 символов)'}
            </label>
            <input
              type="password"
              required
              minLength={mode === 'admin' ? 1 : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-violet-700 text-sm font-semibold text-white transition-colors hover:bg-violet-800 disabled:bg-zinc-400 cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            <span>
              {loading
                ? 'Выполнение...'
                : mode === 'login'
                ? 'Войти'
                : mode === 'register'
                ? 'Создать аккаунт'
                : adminClaimed === false
                ? 'Задать пароль администратора и войти'
                : 'Войти как администратор'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
