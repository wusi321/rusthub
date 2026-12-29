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
  Trophy,
} from 'lucide-react';
import {
  allProjects,
  siteContributors,
  siteStatistics,
  starHistory,
} from '../data/repository';
import { categories, categoryIcon } from '../lib/categories';
import { computeGrowth } from '../lib/trending';
import { formatDate, formatNumber } from '../lib/format';
import { useSeo } from '../lib/seo';
import ProjectCard, { useLang } from '../components/ProjectCard';
import RadarHero from '../components/RadarHero';
import { CountUp, Reveal } from '../lib/motion';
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

  const topStarred = useMemo(
    () => [...allProjects].sort((a, b) => b.stars - a.stars).slice(0, 5),
    [],
  );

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
      <section className="relative overflow-hidden py-12">
        <RadarHero />
        <div className="relative">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Discover the <span className="text-rust">Rust</span> Ecosystem.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600 dark:text-zinc-300 sm:text-lg">
          {t('home.heroDescription')}
        </p>
        <form
          onSubmit={onSearch}
          className="mt-8 flex max-w-xl items-center gap-2"
          role="search"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('home.heroSearchPlaceholder')}
              aria-label={t('home.heroSearchPlaceholder')}
              className="w-full rounded-md border border-zinc-300 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-rust focus:ring-2 focus:ring-rust/30 dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-md bg-rust px-4 py-3 text-sm font-medium text-white transition duration-300 hover:-translate-y-0.5 hover:bg-rust-dark hover:shadow-raised active:translate-y-0"
          >
            {t('home.search')}
          </button>
        </form>
        </div>
      </section>

      <section aria-label={t('home.stats.totalProjects')}>
        <Reveal>
          <dl className="grid grid-cols-2 border-y border-zinc-200 dark:border-zinc-800 lg:grid-cols-4">
            {statCards.map(({ icon: Icon, label, value }, i) => (
              <div
                key={label}
                className={`px-4 py-6 ${i > 0 ? 'border-l border-zinc-200 dark:border-zinc-800' : ''} ${i >= 2 ? 'max-lg:border-t max-lg:border-zinc-200 dark:max-lg:border-zinc-800' : ''} ${i === 2 ? 'max-lg:border-l-0' : ''}`}
              >
                <dt className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                  <Icon className="h-4 w-4 text-rust" aria-hidden />
                  {label}
                </dt>
                <dd
                  className={`type-number mt-2 ${i === 1 ? 'text-3xl font-semibold text-rust sm:text-4xl' : 'text-2xl font-semibold sm:text-3xl'}`}
                >
                  <CountUp value={value} />
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
        {stats.generated_at && (
          <p className="type-caption mt-3 text-right">
            {t('home.stats.generatedAt', { date: formatDate(stats.generated_at, lang) })}
          </p>
        )}
      </section>

      <section className="mt-12">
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
            {trending.items.map(({ project, growth }, i) => (
              <Reveal key={project.id} delay={(i % 3) * 80} className="h-full">
                <ProjectCard project={project} growth={growth} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12">
        <SectionHeading
          title={t('home.rankingsTitle')}
          subtitle={t('home.rankingsSubtitle')}
          action={
            <Link
              to={`/${lang}/rankings`}
              className="inline-flex items-center gap-1 text-sm font-medium text-rust hover:underline"
            >
              {t('home.rankingsCta')} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        {topStarred.length === 0 ? (
          <EmptyState message={t('common.empty')} />
        ) : (
          <Reveal>
            <ol className="divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {topStarred.map((project, i) => (
                <li key={project.id}>
                  <Link
                    to={`/${lang}/project/${project.slug}`}
                    className="group flex items-center gap-4 px-4 py-3 transition duration-300 hover:bg-orange-50/60 dark:hover:bg-zinc-800/60"
                  >
                    <span
                      className={`flex w-8 shrink-0 items-center justify-center type-number text-lg font-semibold ${
                        i === 0
                          ? 'text-amber-500 dark:text-amber-400'
                          : i === 1
                            ? 'text-zinc-500 dark:text-zinc-300'
                            : i === 2
                              ? 'text-amber-700 dark:text-amber-500'
                              : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {i === 0 ? (
                        <Trophy className="h-5 w-5" aria-hidden />
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold transition group-hover:text-rust">
                        {project.name}
                      </span>
                      <span className="block truncate text-sm text-zinc-500 dark:text-zinc-400">
                        {project.description ?? project.full_name}
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold tabular-nums">
                      <Star className="h-4 w-4 text-rust" aria-hidden />
                      {formatNumber(project.stars)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </Reveal>
        )}
      </section>

      <section className="mt-12">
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
          <Reveal>
            <ul className="divide-y divide-zinc-100 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {recentlyAdded.map((project) => (
                <li key={project.id}>
                  <Link
                    to={`/${lang}/project/${project.slug}`}
                    className="group flex items-baseline gap-4 px-4 py-3 transition hover:bg-white dark:hover:bg-zinc-900"
                  >
                    <span className="w-40 shrink-0 truncate font-medium transition group-hover:text-rust sm:w-48">
                      {project.name}
                    </span>
                    <span className="hidden min-w-0 flex-1 truncate text-sm text-zinc-500 dark:text-zinc-400 md:block">
                      {project.description ?? project.full_name}
                    </span>
                    <span className="type-number ml-auto inline-flex shrink-0 items-center gap-1 text-sm">
                      <Star className="h-4 w-4 text-rust" aria-hidden />
                      {formatNumber(project.stars)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </section>

      <section className="mt-12">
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
        <Reveal>
          <ul className="grid border-t border-zinc-200 dark:border-zinc-800 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat) => {
              const Icon = categoryIcon(cat.id);
              const count =
                stats.by_category[cat.id] ??
                allProjects.filter((pr) => pr.category.includes(cat.id)).length;
              return (
                <li key={cat.id} className="border-b border-zinc-200 dark:border-zinc-800">
                  <Link
                    to={`/${lang}/explore?category=${encodeURIComponent(cat.id)}`}
                    className="group flex items-center gap-3 px-4 py-4 transition hover:bg-white dark:hover:bg-zinc-900"
                  >
                    <Icon className="h-5 w-5 shrink-0 text-rust" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium transition group-hover:text-rust">
                        {cat.name[lang] || cat.name.en}
                      </span>
                      <span className="type-caption block">
                        {t('home.projectsCount', { count: formatNumber(count) })}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-rust"
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </section>
      <Reveal className="mt-12">
        <section className="rounded-xl border border-zinc-200 bg-white px-6 py-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="type-section-title">
            {t('home.contributorsTitle')}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
            {t('home.contributorsSubtitle')}
          </p>
          <div className="mt-6 flex items-center justify-center">
            {siteContributors.contributors.slice(0, 8).map((c) => (
              <a
                key={c.login}
                href={c.profile_url}
                target="_blank"
                rel="noreferrer"
                title={c.name}
                className="-ml-2 first:ml-0 transition duration-300 hover:z-10 hover:-translate-y-0.5"
              >
                <img
                  src={c.avatar_url}
                  alt={c.name}
                  loading="lazy"
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-full border-2 border-white object-cover dark:border-zinc-900"
                />
              </a>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={`/${lang}/contributors`}
              className="inline-flex items-center gap-2 rounded-md bg-rust px-4 py-2 text-sm font-medium text-white transition duration-300 hover:-translate-y-0.5 hover:bg-rust-dark hover:shadow-raised"
            >
              {t('home.contributorsCta')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a
              href="https://github.com/wusi321/rusthub/blob/main/docs/CONTRIBUTING.md"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition duration-300 hover:-translate-y-0.5 hover:border-rust hover:text-rust dark:border-zinc-700"
            >
              {t('home.contributorsJoin')}
            </a>
          </div>
        </section>
      </Reveal>
    </PageContainer>
  );
}
