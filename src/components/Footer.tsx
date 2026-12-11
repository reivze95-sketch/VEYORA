import React from 'react';
import { CATEGORIES } from '../data/catalog';
import { CATEGORY_LABELS_I18N, UI_TEXT } from '../i18n/translations';
import { CategoryId, LanguageCode } from '../types/shop';
import { AppView } from './Header';
import { VeyoraLogo } from './VeyoraLogo';

interface FooterProps {
  language: LanguageCode;
  onSelectCategory: (category: CategoryId | 'all') => void;
  onNavigate: (view: AppView) => void;
}

export const Footer: React.FC<FooterProps> = ({
  language,
  onSelectCategory,
  onNavigate,
}) => {
  const t = UI_TEXT[language];
  const catLabels = CATEGORY_LABELS_I18N[language];

  return (
    <footer className="mt-20 border-t border-zinc-200 bg-zinc-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <VeyoraLogo size="sm" />
            <p className="mt-2.5 text-sm font-semibold text-zinc-900">
              {t.brandSlogan}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600">
              {t.demoNote}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-zinc-950">
              {t.navCatalog}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-zinc-600">
              {CATEGORIES.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onNavigate('catalog');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hover:text-zinc-950 hover:underline cursor-pointer"
                  >
                    {catLabels[cat.id]}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-zinc-950">
              {t.filters}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-zinc-600">
              {CATEGORIES.slice(4).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onNavigate('catalog');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hover:text-zinc-950 hover:underline cursor-pointer"
                  >
                    {catLabels[cat.id]}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-zinc-950">
              {t.navAccount}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-zinc-600">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('favorites');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-zinc-950 hover:underline cursor-pointer"
                >
                  {t.navFavorites}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('account');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-zinc-950 hover:underline cursor-pointer"
                >
                  {t.navAccount}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('seller');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-zinc-950 hover:underline cursor-pointer"
                >
                  {t.navSeller}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('admin');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-zinc-950 hover:underline cursor-pointer"
                >
                  {t.navAdmin}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500">
          <span>© 2026 VEYORA · RU / EN / UZ</span>
          <span>
            {t.demoNote}
          </span>
        </div>
      </div>
    </footer>
  );
};
