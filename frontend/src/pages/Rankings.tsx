import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Crown,
  GitFork,
  LayoutGrid,
  Medal,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import type { Project } from '../types';
import { allProjects, starHistory } from '../data/repository';
import { categories, categoryIcon } from '../lib/categories';
import { computeGrowth } from '../lib/trending';
import { formatDate, formatNumber, formatRelative } from '../lib/format';
import { useSeo } from '../lib/seo';
import { useLang } from '../components/ProjectCard';
import { Reveal, usePrefersReducedMotion } from '../lib/motion';
import {
  AccumulatingNotice,
  Badge,
  EmptyState,
  GithubIcon,
  PageContainer,
} from '../components/ui';

const TABS = [
  { key: 'starred', icon: Star },
  { key: 'forked', icon: GitFork },
  { key: 'growing', icon: TrendingUp },
  { key: 'active', icon: Activity },
  { key: 'newest', icon: Sparkles },
  { key: 'champions', icon: Crown },
] as const;

type TabKey = (typeof TABS)[number]['key'];

const TOP_N = 20;

interface RankedEntry {
  project: Project;
  /** Primary metric, already formatted for display. */
  metric: string;
  /** Secondary line under the metric (rate, date, …). */
  sub?: string;
  /** Bar length relative to the leader, 0–1. See methodology note per tab. */
  ratio: number;
}

const MEDALS = [
  {
    icon: Trophy,
    ring: 'border-amber-400/70 dark:border-amber-400/60',
    badge: 'bg-amber-400 text-amber-950',
    text: 'text-amber-500 dark:text-amber-400',
  },
  {
    icon: Medal,
    ring: 'border-zinc-300 dark:border-zinc-500',
    badge: 'bg-zinc-300 text-zinc-800 dark:bg-zinc-400 dark:text-zinc-900',
    text: 'text-zinc-400 dark:text-zinc-300',
  },
  {
    icon: Medal,
    ring: 'border-amber-700/60 dark:border-amber-700/70',
    badge: 'bg-amber-700 text-amber-50',
    text: 'text-amber-700 dark:text-amber-500',
  },
] as const;

/** Animated share-of-leader bar; width transitions in, instant if reduced motion. */
function RankBar({ ratio, delay = 0 }: { ratio: number; delay?: number }) {
  const reduced = usePrefersReducedMotion();
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  const [width, setWidth] = useState(reduced ? pct : 0);
  useEffect(() => {
    if (reduced) {
      setWidth(pct);
      return;
    }
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setWidth(pct)),
    );
    return () => cancelAnimationFrame(raf);
  }, [pct, reduced]);
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
      aria-hidden
    >
      <div
        className="rank-bar h-full rounded-full bg-rust"
        style={{ width: `${width}%`, transitionDelay: `${delay}ms` }}
      />
    </div>
  );
}

function CategoryTags({ project }: { project: Project }) {
  const lang = useLang();
  return (
    <>
      {project.category.slice(0, 2).map((c) => {
        const cat = categories.find((x) => x.id === c);
        return (
          <Link key={c} to={`/${lang}/explore?category=${encodeURIComponent(c)}`}>
            <Badge>{cat ? cat.name[lang] || cat.name.en : c}</Badge>
          </Link>
        );
      })}
    </>
  );
}

function PodiumCard({
  entry,
  rank,
  delay,
}: {
  entry: RankedEntry;
  rank: number;
  delay: number;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const { project } = entry;
  const medal = MEDALS[rank - 1];
  const MedalIcon = medal.icon;
  const first = rank === 1;
  return (
    <Reveal delay={delay} className="h-full">
      <article
        className={`group flex h-full flex-col rounded-2xl border-2 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-rust/5 dark:bg-zinc-900 ${medal.ring} ${
          first ? 'p-6 sm:-mt-4 sm:pb-8' : 'p-5'
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${medal.badge}`}
          >
            <MedalIcon className="h-3.5 w-3.5" aria-hidden />
            {t('rankings.rank', { rank })}
          </span>
          <a
            href={project.github_url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${project.full_name} on GitHub`}
            className="rounded-md p-1 text-zinc-400 transition hover:text-rust"
          >
            <GithubIcon className="h-5 w-5" />
          </a>
        </div>
        <h3 className={`mt-4 truncate font-bold ${first ? 'text-2xl' : 'text-xl'}`}>
          <Link to={`/${lang}/project/${project.slug}`} className="transition hover:text-rust">
            {project.name}
          </Link>
        </h3>
        <p className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {project.full_name}
        </p>
        <p className="mt-2 line-clamp-2 flex-1 text-sm text-zinc-600 dark:text-zinc-300">
          {project.description ?? '—'}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          <CategoryTags project={project} />
        </div>
        <p className={`mt-4 font-mono font-bold tabular-nums ${first ? 'text-3xl' : 'text-2xl'} ${medal.text}`}>
          {entry.metric}
        </p>
        {entry.sub && (
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{entry.sub}</p>
        )}
        <div className="mt-3">
          <RankBar ratio={entry.ratio} delay={delay} />
        </div>
      </article>
    </Reveal>
  );
}

function RankRow({
  entry,
  rank,
  delay,
}: {
  entry: RankedEntry;
  rank: number;
  delay: number;
}) {
  const lang = useLang();
  const { project } = entry;
  return (
    <Reveal as="li" delay={delay}>
      <div className="group flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3.5 transition duration-300 hover:-translate-y-0.5 hover:border-rust/60 hover:shadow-md hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/60 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
        <span className="w-8 shrink-0 font-mono text-lg font-bold tabular-nums text-zinc-300 dark:text-zinc-600">
          {rank}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">
            <Link to={`/${lang}/project/${project.slug}`} className="transition hover:text-rust">
              {project.name}
            </Link>
            <span className="ml-2 hidden font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400 md:inline">
              {project.full_name}
            </span>
          </p>
          <p className="mt-0.5 line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">
            {project.description ?? '—'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <CategoryTags project={project} />
          </div>
          <div className="mt-2.5 max-w-md">
            <RankBar ratio={entry.ratio} delay={delay} />
          </div>
        </div>
        <div className="shrink-0 sm:text-right">
          <p className="font-mono text-lg font-bold tabular-nums">{entry.metric}</p>
          {entry.sub && (
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{entry.sub}</p>
          )}
        </div>
        <a
          href={project.github_url}
          target="_blank"
          rel="noreferrer"
          aria-label={`${project.full_name} on GitHub`}
          className="hidden shrink-0 rounded-md p-1 text-zinc-400 transition hover:text-rust sm:block"
        >
          <GithubIcon className="h-5 w-5" />
        </a>
      </div>
    </Reveal>
  );
}

function Champions() {
  const { t } = useTranslation();
  const lang = useLang();
  const champions = useMemo(
    () =>
      categories.map((cat) => {
        const inCategory = allProjects
          .filter((p) => p.category.includes(cat.id))
          .sort((a, b) => b.stars - a.stars);
        return { cat, champion: inCategory[0] ?? null, count: inCategory.length };
      }),
    [],
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {champions.map(({ cat, champion, count }, i) => {
        const Icon: LucideIcon = categoryIcon(cat.id);
        return (
          <Reveal key={cat.id} delay={(i % 3) * 70} className="h-full">
            <article className="flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-rust/60 hover:shadow-lg hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/60">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Icon className="h-5 w-5 text-rust" aria-hidden />
                  {cat.name[lang] || cat.name.en}
                </p>
                <Badge>{t('rankings.categoryCount', { count })}</Badge>
              </div>
              {champion ? (
                <>
                  <p className="mt-4 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-amber-600 dark:text-amber-400">
                    <Crown className="h-4 w-4" aria-hidden />
                    {t('rankings.champion')}
                  </p>
                  <h3 className="mt-1 truncate text-xl font-bold">
                    <Link
                      to={`/${lang}/project/${champion.slug}`}
                      className="transition hover:text-rust"
                    >
                      {champion.name}
                    </Link>
                  </h3>
                  <p className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    {champion.full_name}
                  </p>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm text-zinc-600 dark:text-zinc-300">
                    {champion.description ?? '—'}
                  </p>
                  <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums">
                    <Star className="h-4 w-4 text-rust" aria-hidden />
                    {formatNumber(champion.stars)}
                    <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                      {t('common.stars')}
                    </span>
                  </p>
                  <Link
                    to={`/${lang}/explore?category=${encodeURIComponent(cat.id)}`}
                    className="mt-3 text-sm font-medium text-rust hover:underline"
                  >
                    {t('categories.browse')} →
                  </Link>
                </>
              ) : (
                <p className="mt-4 flex-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {t('categories.none')}
                </p>
              )}
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}

export default function Rankings() {
  const { t } = useTranslation();
  const lang = useLang();
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab');
  const tab: TabKey = TABS.some((x) => x.key === rawTab)
    ? (rawTab as TabKey)
    : 'starred';
  useSeo(t('rankings.title'), t('rankings.description'));

  const selectTab = (key: TabKey) => {
    setParams(key === 'starred' ? {} : { tab: key }, { replace: false });
  };

  const growth = useMemo(
    () => (tab === 'growing' ? computeGrowth(allProjects, starHistory, 7) : null),
    [tab],
  );

  const entries: RankedEntry[] | null = useMemo(() => {
    const byStarsDesc = [...allProjects].sort((a, b) => b.stars - a.stars);
    switch (tab) {
      case 'starred': {
        const top = byStarsDesc.slice(0, TOP_N);
        const leader = top[0]?.stars || 1;
        return top.map((project) => ({
          project,
          metric: formatNumber(project.stars),
          sub: t('common.stars'),
          ratio: project.stars / leader,
        }));
      }
      case 'forked': {
        const top = [...allProjects]
          .sort((a, b) => b.forks - a.forks)
          .slice(0, TOP_N);
        const leader = top[0]?.forks || 1;
        return top.map((project) => ({
          project,
          metric: formatNumber(project.forks),
          sub: t('common.forks'),
          ratio: project.forks / leader,
        }));
      }
      case 'growing': {
        if (!growth) return null;
        const top = [...growth].sort((a, b) => b.growth - a.growth).slice(0, TOP_N);
        const leader = Math.max(top[0]?.growth ?? 0, 1);
        return top.map((g) => ({
          project: g.project,
          metric: `+${formatNumber(g.growth)}`,
          sub:
            g.rate !== null
              ? t('rankings.growthSub', {
                  rate: g.rate.toFixed(1),
                  date: formatDate(g.baselineDate, lang),
                })
              : t('rankings.growthSubNoRate', {
                  date: formatDate(g.baselineDate, lang),
                }),
          ratio: Math.max(g.growth, 0) / leader,
        }));
      }
      case 'active': {
        const top = [...allProjects]
          .filter((p) => p.pushed_at)
          .sort((a, b) => (b.pushed_at ?? '').localeCompare(a.pushed_at ?? ''))
          .slice(0, TOP_N);
        const now = Date.now();
        return top.map((project) => {
          const ageDays =
            (now - new Date(project.pushed_at as string).getTime()) / 86400000;
          return {
            project,
            metric: formatRelative(project.pushed_at, lang),
            sub: t('rankings.lastPush', {
              date: formatDate(project.pushed_at, lang),
            }),
            // Bar = recency within the last year (today = full, ≥365d = empty).
            ratio: Math.max(0.04, 1 - ageDays / 365),
          };
        });
      }
      case 'newest': {
        const top = [...allProjects]
          .filter((p) => p.created_at)
          .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
          .slice(0, TOP_N);
        const newest = top[0]?.created_at
          ? new Date(top[0].created_at).getTime()
          : Date.now();
        const oldest = top[top.length - 1]?.created_at
          ? new Date(top[top.length - 1].created_at as string).getTime()
          : newest;
        const span = Math.max(newest - oldest, 1);
        return top.map((project) => ({
          project,
          metric: formatDate(project.created_at, lang),
          sub: t('rankings.createdAgo', {
            time: formatRelative(project.created_at, lang),
          }),
          // Bar = position within the shown range (newest = full).
          ratio:
            0.08 +
            0.92 *
              (1 -
                (newest - new Date(project.created_at as string).getTime()) / span),
        }));
      }
      default:
        return null;
    }
  }, [tab, growth, lang, t]);

  const latestSnapshot = starHistory[starHistory.length - 1];

  return (
    <PageContainer>
      <div className="py-10">
        <h1 className="flex items-center gap-2.5 text-3xl font-bold tracking-tight">
          <Trophy className="h-8 w-8 text-rust" aria-hidden />
          {t('rankings.heading')}
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-500 dark:text-zinc-400">
          {t('rankings.subtitle', { count: formatNumber(allProjects.length) })}
        </p>
      </div>

      <div
        className="mb-4 flex flex-wrap gap-1 rounded-xl border border-zinc-300 p-1 dark:border-zinc-700 sm:inline-flex"
        role="tablist"
        aria-label={t('rankings.heading')}
      >
        {TABS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => selectTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition duration-200 ${
              tab === key
                ? 'bg-rust text-white shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {t(`rankings.tabs.${key}`)}
          </button>
        ))}
      </div>

      <p className="mb-8 flex items-start gap-1.5 text-sm text-zinc-500 dark:text-zinc-400">
        <LayoutGrid className="mt-0.5 h-4 w-4 shrink-0 text-rust" aria-hidden />
        {t(`rankings.method.${tab}`, {
          top: TOP_N,
          total: formatNumber(allProjects.length),
        })}
      </p>

      {tab === 'champions' ? (
        <Champions />
      ) : tab === 'growing' && entries === null ? (
        <>
          <AccumulatingNotice
            title={t('rankings.growingAccumulating')}
            detail={t('rankings.growingAccumulatingDetail', {
              snapshots: starHistory.length,
              latest: latestSnapshot
                ? formatDate(latestSnapshot.date, lang)
                : '—',
            })}
          />
          <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
            {t('rankings.growingFallback')}{' '}
            <button
              type="button"
              onClick={() => selectTab('starred')}
              className="font-medium text-rust hover:underline"
            >
              {t('rankings.tabs.starred')}
            </button>
            {' · '}
            <Link to={`/${lang}/trending`} className="font-medium text-rust hover:underline">
              {t('nav.trending')}
            </Link>
          </p>
        </>
      ) : !entries || entries.length === 0 ? (
        <EmptyState message={t('rankings.empty')} />
      ) : (
        <div key={tab}>
          {/* Podium: 2nd / 1st / 3rd on wide screens, stacked in rank order on mobile. */}
          <div className="grid items-start gap-4 md:grid-cols-3">
            {entries.slice(0, 3).map((entry, i) => (
              <div
                key={entry.project.id}
                className={
                  i === 0
                    ? 'order-1 md:order-2'
                    : i === 1
                      ? 'order-2 md:order-1'
                      : 'order-3'
                }
              >
                <PodiumCard entry={entry} rank={i + 1} delay={i * 90} />
              </div>
            ))}
          </div>
          {entries.length > 3 && (
            <ol className="mt-6 space-y-3">
              {entries.slice(3).map((entry, i) => (
                <RankRow
                  key={entry.project.id}
                  entry={entry}
                  rank={i + 4}
                  delay={Math.min(i, 8) * 45}
                />
              ))}
            </ol>
          )}
          <p className="mt-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
            {t('rankings.showingTop', {
              shown: entries.length,
              total: formatNumber(allProjects.length),
            })}
          </p>
        </div>
      )}
    </PageContainer>
  );
}
