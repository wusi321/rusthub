import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { allProjects, matchesQuery, starHistory } from '../data/repository';
import { categories } from '../lib/categories';
import { growthByProjectId } from '../lib/trending';
import { formatNumber } from '../lib/format';
import { useSeo } from '../lib/seo';
import ProjectCard, { useLang } from '../components/ProjectCard';
import { Reveal } from '../lib/motion';
import {
  AccumulatingNotice,
  EmptyState,
  PageContainer,
  inputClass,
  labelClass,
} from '../components/ui';
import type { Project } from '../types';

const PAGE_SIZE = 12;
const SORTS = [
  'trending',
  'most-stars',
  'recently-added',
  'recently-updated',
  'fastest-growing',
  'most-forked',
] as const;
type SortKey = (typeof SORTS)[number];

const TYPES = ['rewrite', 'alternative', 'new', 'port', 'rust-core', 'unknown'];
const STATUSES = ['active', 'maintenance', 'inactive', 'archived', 'unknown'];
const STAR_BUCKETS = [0, 100, 500, 1000, 5000, 10000, 50000];
const UPDATED_BUCKETS = [0, 30, 90, 180, 365];

export default function Explore() {
  const { t } = useTranslation();
  const lang = useLang();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  useSeo(t('explore.title'), t('explore.description'));

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const subcategory = params.get('subcategory') ?? '';
  const type = params.get('type') ?? '';
  const minStars = Number(params.get('stars') ?? 0) || 0;
  const license = params.get('license') ?? '';
  const platform = params.get('platform') ?? '';
  const status = params.get('status') ?? '';
  const updatedDays = Number(params.get('updated') ?? 0) || 0;
  const sortParam = params.get('sort') ?? 'most-stars';
  const sort: SortKey = (SORTS as readonly string[]).includes(sortParam)
    ? (sortParam as SortKey)
    : 'most-stars';
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  const licenses = useMemo(
    () =>
      [...new Set(allProjects.map((p) => p.license).filter((l): l is string => !!l))].sort(),
    [],
  );
  const platforms = useMemo(
    () => [...new Set(allProjects.flatMap((p) => p.platforms))].sort(),
    [],
  );
  const subcategories = useMemo(() => {
    const cats = category
      ? categories.filter((c) => c.id === category)
      : categories;
    return cats.flatMap((c) => c.subcategories);
  }, [category]);

  const growth7 = useMemo(
    () => growthByProjectId(allProjects, starHistory, 7),
    [],
  );
  const growthSortUnavailable =
    (sort === 'trending' || sort === 'fastest-growing') && growth7 === null;

  const filtered = useMemo(() => {
    const cutoff = updatedDays
      ? Date.now() - updatedDays * 86400000
      : null;
    const list = allProjects.filter((p) => {
      if (q && !matchesQuery(p, q)) return false;
      if (category && !p.category.includes(category)) return false;
      if (subcategory && !p.subcategory.includes(subcategory)) return false;
      if (type && p.project_type !== type) return false;
      if (p.stars < minStars) return false;
      if (license && p.license !== license) return false;
      if (platform && !p.platforms.includes(platform)) return false;
      if (status && p.status !== status) return false;
      if (cutoff !== null) {
        const pushed = p.pushed_at ? new Date(p.pushed_at).getTime() : 0;
        if (pushed < cutoff) return false;
      }
      return true;
    });

    const byGrowth = (a: Project, b: Project, useRate: boolean) => {
      const ga = growth7?.get(a.id);
      const gb = growth7?.get(b.id);
      if (!ga && !gb) return b.stars - a.stars;
      if (!ga) return 1;
      if (!gb) return -1;
      if (useRate) return (gb.rate ?? -Infinity) - (ga.rate ?? -Infinity);
      return gb.growth - ga.growth || b.stars - a.stars;
    };

    switch (sort) {
      case 'trending':
        list.sort((a, b) => byGrowth(a, b, false));
        break;
      case 'fastest-growing':
        list.sort((a, b) => byGrowth(a, b, true));
        break;
      case 'recently-added':
        list.sort((a, b) => b.added_at.localeCompare(a.added_at));
        break;
      case 'recently-updated':
        list.sort((a, b) => (b.pushed_at ?? '').localeCompare(a.pushed_at ?? ''));
        break;
      case 'most-forked':
        list.sort((a, b) => b.forks - a.forks);
        break;
      default:
        list.sort((a, b) => b.stars - a.stars);
    }
    return list;
  }, [q, category, subcategory, type, minStars, license, platform, status, updatedDays, sort, growth7]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const hasFilters = Boolean(
    q || category || subcategory || type || minStars || license || platform || status || updatedDays,
  );

  const select = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    options: { value: string; label: string }[],
  ) => (
    <div>
      <label className={labelClass}>{label}</label>
      <select
        className={inputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <PageContainer>
      <div className="py-8">
        <h1 className="type-page-title">{t('explore.heading')}</h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">{t('explore.subtitle')}</p>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500"
          aria-hidden
        />
        <input
          value={q}
          onChange={(e) => update({ q: e.target.value })}
          placeholder={t('explore.searchPlaceholder')}
          aria-label={t('explore.searchPlaceholder')}
          className="w-full rounded-md border border-zinc-300 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-rust focus:ring-2 focus:ring-rust/30 dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          className="inline-flex items-center gap-2 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium transition hover:border-rust dark:border-zinc-700 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          {filtersOpen ? t('explore.filters.hide') : t('explore.filters.show')}
        </button>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {t('explore.results', { count: formatNumber(filtered.length) })}
        </p>
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="sort" className="text-sm text-zinc-500 dark:text-zinc-400">
            {t('explore.sort.label')}
          </label>
          <select
            id="sort"
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-rust dark:border-zinc-700 dark:bg-zinc-900"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
          >
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {t(`explore.sort.${s}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside
          className={`${filtersOpen ? 'block' : 'hidden'} space-y-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 lg:block lg:self-start lg:rounded-none lg:border-0 lg:border-r lg:bg-transparent lg:py-0 lg:pl-0 lg:pr-6 dark:lg:bg-transparent`}
        >
          {select(t('explore.filters.category'), category, (v) =>
            update({ category: v, subcategory: '' }),
            [
              { value: '', label: t('explore.filters.all') },
              ...categories.map((c) => ({
                value: c.id,
                label: c.name[lang] || c.name.en,
              })),
            ],
          )}
          {subcategories.length > 0 && (
            <div className="ml-4 border-l border-zinc-200 pl-4 dark:border-zinc-800">
              {select(t('explore.filters.subcategory'), subcategory, (v) =>
              update({ subcategory: v }),
              [
                { value: '', label: t('explore.filters.all') },
                ...subcategories.map((s) => ({
                  value: s.id,
                  label: s.name[lang] || s.name.en,
                })),
              ],
              )}
            </div>
          )}
          {select(t('explore.filters.type'), type, (v) => update({ type: v }), [
            { value: '', label: t('explore.filters.all') },
            ...TYPES.map((v) => ({ value: v, label: t(`types.${v}`) })),
          ])}
          {select(
            t('explore.filters.stars'),
            String(minStars),
            (v) => update({ stars: v === '0' ? '' : v }),
            STAR_BUCKETS.map((v) => ({
              value: String(v),
              label:
                v === 0
                  ? t('explore.filters.anyStars')
                  : t('explore.filters.starsGte', { count: formatNumber(v) }),
            })),
          )}
          {select(t('explore.filters.license'), license, (v) => update({ license: v }), [
            { value: '', label: t('explore.filters.all') },
            ...licenses.map((l) => ({ value: l, label: l })),
          ])}
          {select(t('explore.filters.platform'), platform, (v) => update({ platform: v }), [
            { value: '', label: t('explore.filters.all') },
            ...platforms.map((p) => ({
              value: p,
              label: t(`platforms.${p}`, { defaultValue: p }),
            })),
          ])}
          {select(t('explore.filters.status'), status, (v) => update({ status: v }), [
            { value: '', label: t('explore.filters.all') },
            ...STATUSES.map((v) => ({ value: v, label: t(`status.${v}`) })),
          ])}
          {select(
            t('explore.filters.updated'),
            String(updatedDays),
            (v) => update({ updated: v === '0' ? '' : v }),
            UPDATED_BUCKETS.map((v) => ({
              value: String(v),
              label:
                v === 0
                  ? t('explore.filters.anyTime')
                  : t('explore.filters.days', { count: v }),
            })),
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={() => setParams(sort !== 'most-stars' ? { sort } : {}, { replace: true })}
              className="inline-flex items-center gap-2 text-sm font-medium text-rust hover:underline"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              {t('explore.filters.clear')}
            </button>
          )}
        </aside>

        <div>
          {growthSortUnavailable && (
            <div className="mb-4">
              <AccumulatingNotice
                title={t('trending.accumulating')}
                detail={t('explore.growthNote')}
              />
            </div>
          )}
          {pageItems.length === 0 ? (
            <EmptyState message={t('explore.empty')} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pageItems.map((project, i) => {
                const g =
                  (sort === 'trending' || sort === 'fastest-growing')
                    ? growth7?.get(project.id)
                    : undefined;
                return (
                  <Reveal key={project.id} delay={(i % 3) * 60} className="h-full">
                    <ProjectCard
                      project={project}
                      growth={g ? { growth: g.growth, rate: g.rate } : undefined}
                    />
                  </Reveal>
                );
              })}
            </div>
          )}

          {pages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => update({ page: String(safePage - 1) })}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium transition duration-200 enabled:hover:border-rust enabled:hover:-translate-y-px disabled:opacity-40 dark:border-zinc-700"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                {t('explore.prev')}
              </button>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                {t('explore.page', { page: safePage, pages })}
              </span>
              <button
                type="button"
                disabled={safePage >= pages}
                onClick={() => update({ page: String(safePage + 1) })}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium transition duration-200 enabled:hover:border-rust enabled:hover:-translate-y-px disabled:opacity-40 dark:border-zinc-700"
              >
                {t('explore.next')}
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </nav>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
