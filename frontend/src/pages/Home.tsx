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
      <section className="relative overflow-hidden py-14 text-center sm:py-20">
        <RadarHero />
        <div className="relative">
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
            className="shrink-0 rounded-xl bg-rust px-5 py-3 text-sm font-medium text-white transition duration-300 hover:-translate-y-0.5 hover:bg-rust-dark hover:shadow-lg hover:shadow-rust/25 active:translate-y-0"
          >
            {t('home.search')}
          </button>
        </form>
        </div>
      </section>

      <section aria-label={t('home.stats.totalProjects')}>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map(({ icon: Icon, label, value }, i) => (
            <Reveal key={label} delay={i * 80}>
              <div className="h-full rounded-xl border border-zinc-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-rust/50 hover:shadow-lg hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/50">
                <Icon className="h-5 w-5 text-rust" aria-hidden />
                <p className="mt-3 font-mono text-2xl font-bold tracking-tight sm:text-3xl">
                  <CountUp value={value} />
                </p>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
              </div>
            </Reveal>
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
            {trending.items.map(({ project, growth }, i) => (
              <Reveal key={project.id} delay={(i % 3) * 80} className="h-full">
                <ProjectCard project={project} growth={growth} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="mt-14">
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
            <ol className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {topStarred.map((project, i) => (
                <li key={project.id}>
                  <Link
                    to={`/${lang}/project/${project.slug}`}
                    className="group flex items-center gap-4 px-5 py-3.5 transition duration-300 hover:bg-orange-50/60 dark:hover:bg-zinc-800/60"
                  >
                    <span
                      className={`flex w-8 shrink-0 items-center justify-center font-mono text-lg font-bold tabular-nums ${
                        i === 0
                          ? 'text-amber-500 dark:text-amber-400'
                          : i === 1
                            ? 'text-zinc-400 dark:text-zinc-300'
                            : i === 2
                              ? 'text-amber-700 dark:text-amber-500'
                              : 'text-zinc-300 dark:text-zinc-600'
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
            {recentlyAdded.map((project, i) => (
              <Reveal key={project.id} delay={(i % 3) * 80} className="h-full">
                <ProjectCard project={project} />
              </Reveal>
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
          {categories.map((cat, i) => {
            const Icon = categoryIcon(cat.id);
            const count =
              stats.by_category[cat.id] ??
              allProjects.filter((p) => p.category.includes(cat.id)).length;
            return (
              <Reveal key={cat.id} delay={(i % 5) * 60} className="h-full">
              <Link
                to={`/${lang}/explore?category=${encodeURIComponent(cat.id)}`}
                className="group block h-full rounded-xl border border-zinc-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-rust/50 hover:shadow-lg hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/50"
              >
                <Icon className="h-6 w-6 text-rust transition-transform duration-300 group-hover:scale-110" aria-hidden />
                <p className="mt-3 font-semibold">{cat.name[lang] || cat.name.en}</p>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {t('home.projectsCount', { count: formatNumber(count) })}
                </p>
              </Link>
              </Reveal>
            );
          })}
        </div>
      </section>
      <Reveal className="mt-14">
        <section className="rounded-2xl border border-zinc-200 bg-white px-6 py-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-2xl font-bold tracking-tight">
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
                className="-ml-2 first:ml-0 transition duration-300 hover:z-10 hover:-translate-y-1"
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-rust px-5 py-2.5 text-sm font-medium text-white transition duration-300 hover:-translate-y-0.5 hover:bg-rust-dark hover:shadow-lg hover:shadow-rust/25"
            >
              {t('home.contributorsCta')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a
              href="https://github.com/wusi321/rusthub/blob/main/docs/CONTRIBUTING.md"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium transition duration-300 hover:-translate-y-0.5 hover:border-rust hover:text-rust dark:border-zinc-700"
            >
              {t('home.contributorsJoin')}
            </a>
          </div>
        </section>
      </Reveal>
    </PageContainer>
  );
}
