import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  FolderGit2,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import { allProjects, siteStatistics, starHistory } from '../data/repository';
import { categories, categoryIcon } from '../lib/categories';
import { computeGrowth } from '../lib/trending';
import { formatCompact, formatDate, formatNumber } from '../lib/format';
import { useSeo } from '../lib/seo';
import ProjectCard, { useLang } from '../components/ProjectCard';
import { EmptyState, PageContainer, SectionHeading } from '../components/ui';

export default function Home() {
  const { t } = useTranslation();
  const lang = useLang();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  useSeo(t('home.title'), t('home.description'));

  const stats = siteStatistics;

  const trending = useMemo(() => {
    const growth = computeGrowth(allProjects, starHistory, 7);
    if (growth) {
      return {
        accumulating: false,
        items: [...growth]
          .sort((a, b) => b.growth - a.growth)
          .slice(0, 6)
          .map((g) => ({ project: g.project, growth: { growth: g.growth, rate: g.rate } })),
      };
    }
    return {
      accumulating: true,
      items: [...allProjects]
        .sort((a, b) => b.stars - a.stars)
        .slice(0, 6)
        .map((project) => ({ project, growth: undefined })),
    };
  }, []);

  const recentlyAdded = useMemo(
    () =>
      [...allProjects]
        .sort((a, b) => b.added_at.localeCompare(a.added_at))
        .slice(0, 6),
    [],
  );

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(`/${lang}/explore${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };

  const statCards = [
    { icon: FolderGit2, label: t('home.stats.totalProjects'), value: stats.total_projects },
    { icon: Star, label: t('home.stats.totalStars'), value: stats.total_stars },
    { icon: TrendingUp, label: t('home.stats.activeProjects'), value: stats.active_projects },
    { icon: Sparkles, label: t('home.stats.newThisWeek'), value: stats.new_this_week },
  ];

  return (
    <PageContainer>
      <section className="py-14 text-center sm:py-20">
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Discover the <span className="text-rust">Rust</span> Ecosystem.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-zinc-500 dark:text-zinc-400 sm:text-lg">
          {t('home.heroDescription')}
        </p>
        <form
          onSubmit={onSearch}
          className="mx-auto mt-8 flex max-w-xl items-center gap-2"
          role="search"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('home.heroSearchPlaceholder')}
              aria-label={t('home.heroSearchPlaceholder')}
              className="w-full rounded-xl border border-zinc-300 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-rust focus:ring-2 focus:ring-rust/30 dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-rust px-5 py-3 text-sm font-medium text-white transition hover:bg-rust-dark"
          >
            {t('home.search')}
          </button>
        </form>
      </section>

      <section aria-label={t('home.stats.totalProjects')}>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <Icon className="h-5 w-5 text-rust" aria-hidden />
              <p className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                {formatCompact(value)}
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
            </div>
          ))}
        </div>
        {stats.generated_at && (
          <p className="mt-3 text-right text-xs text-zinc-400 dark:text-zinc-500">
            {t('home.stats.generatedAt', { date: formatDate(stats.generated_at, lang) })}
          </p>
        )}
      </section>

      <section className="mt-14">
        <SectionHeading
          title={t('home.trending')}
          subtitle={trending.accumulating ? t('home.trendingFallback') : t('home.trendingSubtitle')}
          action={
            <Link
              to={`/${lang}/trending`}
              className="inline-flex items-center gap-1 text-sm font-medium text-rust hover:underline"
            >
              {t('home.viewAll')} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        {trending.items.length === 0 ? (
          <EmptyState message={t('common.empty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trending.items.map(({ project, growth }) => (
              <ProjectCard key={project.id} project={project} growth={growth} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-14">
        <SectionHeading
          title={t('home.recentlyAdded')}
          subtitle={t('home.recentlyAddedSubtitle')}
          action={
            <Link
              to={`/${lang}/explore?sort=recently-added`}
              className="inline-flex items-center gap-1 text-sm font-medium text-rust hover:underline"
            >
              {t('home.viewAll')} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        {recentlyAdded.length === 0 ? (
          <EmptyState message={t('common.empty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentlyAdded.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-14">
        <SectionHeading
          title={t('home.categories')}
          subtitle={t('home.categoriesSubtitle')}
          action={
            <Link
              to={`/${lang}/categories`}
              className="inline-flex items-center gap-1 text-sm font-medium text-rust hover:underline"
            >
              {t('home.viewAll')} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => {
            const Icon = categoryIcon(cat.id);
            const count =
              stats.by_category[cat.id] ??
              allProjects.filter((p) => p.category.includes(cat.id)).length;
            return (
              <Link
                key={cat.id}
                to={`/${lang}/explore?category=${encodeURIComponent(cat.id)}`}
                className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-rust/50 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <Icon className="h-6 w-6 text-rust" aria-hidden />
                <p className="mt-3 font-semibold">{cat.name[lang] || cat.name.en}</p>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {t('home.projectsCount', { count: formatNumber(count) })}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </PageContainer>
  );
}
