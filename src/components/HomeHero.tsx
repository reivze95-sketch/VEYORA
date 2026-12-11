import React, { useState } from 'react';
import { ArrowRight, Package } from 'lucide-react';
import { UI_TEXT } from '../i18n/translations';
import { CategoryId, LanguageCode } from '../types/shop';

interface HomeHeroProps {
  language: LanguageCode;
  onBrowseCatalog: () => void;
  onQuickSearch: (query: string) => void;
  onSelectCategory: (cat: CategoryId) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_anyshop_showcase_1796980588472.jpg';

export const HomeHero: React.FC<HomeHeroProps> = ({
  language,
  onBrowseCatalog,
  onQuickSearch,
  onSelectCategory,
}) => {
  const [imgError, setImgError] = useState(false);
  const t = UI_TEXT[language];

  const quickTerms =
    language === 'en'
      ? ['computer', 'laptop', 'smartphone', 'headphones', 'watch', 'sneakers']
      : language === 'uz'
      ? ['kompyuter', 'noutbuk', 'telefon', 'quloqchin', 'soat', 'krossovka']
      : ['компьютер', 'ноутбук', 'телефон', 'наушники', 'часы', 'кроссовки'];

  return (
    <section className="border-b border-zinc-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-6 sm:p-10 lg:col-span-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                {t.heroTag}
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
                {t.heroTitle}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-zinc-600 sm:text-base">
                {t.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBrowseCatalog}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-violet-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-800 cursor-pointer"
                >
                  <span>{t.heroBrowse}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategory('computers')}
                  className="inline-flex h-11 items-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-900 transition-colors hover:border-violet-700 hover:text-violet-700 cursor-pointer"
                >
                  {t.heroElectronics}
                </button>
              </div>
            </div>

            <div className="mt-8 border-t border-zinc-200 pt-5">
              <div className="text-xs font-medium text-zinc-500">
                {t.heroPopular}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {quickTerms.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onQuickSearch(term)}
                    className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-violet-700 hover:text-violet-700 cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Flagship Studio Photography Column */}
          <div className="relative min-h-[280px] overflow-hidden rounded-2xl border border-zinc-200 bg-[#F5F5F7] lg:col-span-7">
            {!imgError ? (
              <img
                src={HERO_IMAGE}
                alt="VEYORA Marketplace Showcase"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center p-8 text-zinc-500">
                <Package className="mb-3 h-10 w-10 stroke-[1.5]" />
                <span className="text-sm font-medium">VEYORA Showcase</span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 text-white">
              <div className="text-xs font-medium text-violet-200">
                VEYORA · {t.brandSlogan}
              </div>
              <div className="mt-1 text-lg font-semibold">
                {language === 'en'
                  ? 'Studio product cards with multi-angle zoom galleries'
                  : language === 'uz'
                  ? 'Koʻp rakursli galereya va kattalashtirish funksiyasi'
                  : 'Студийные карточки товаров с фотогалереей и увеличением'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
