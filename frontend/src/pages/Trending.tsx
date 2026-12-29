import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Star, TrendingUp } from 'lucide-react';
import { allProjects, starHistory } from '../data/repository';
import { computeGrowth, type Growth, type PeriodDays } from '../lib/trending';
import { formatCompact, formatDate, formatNumber, formatRelative } from '../lib/format';
import { useSeo } from '../lib/seo';
import ProjectCard, { useLang } from '../components/ProjectCard';
import { Reveal } from '../lib/motion';
import {
  AccumulatingNotice,
  EmptyState,
  PageContainer,
  GithubIcon,
  SectionHeading,
} from '../components/ui';

const PERIODS: { days: PeriodDays; key: string }[] = [
  { days: 1, key: 'daily' },
  { days: 7, key: 'weekly' },
  { days: 30, key: 'monthly' },
];

function GrowthRow({ item, rank }: { item: Growth; rank: number }) {
  const { t } = useTranslation();
  const lang = useLang();
  const { project } = item;
  return (
    <li className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-zinc-900">
      <span className="w-8 shrink-0 text-center text-lg font-bold text-zinc-300 dark:text-zinc-600">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          <Link to={`/${lang}/project/${project.slug}`} className="transition hover:text-rust">
            {project.name}
          </Link>
          <span className="ml-2 font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
            {project.full_name}
          </span>
        </p>
        <p className="mt-0.5 line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">
          {project.description ?? '—'}
        </p>
        <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
          {t('trending.updated', { time: formatRelative(project.pushed_at, lang) })}
          {' · '}
          {t('trending.since', { date: formatDate(item.baselineDate, lang) })}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="inline-flex items-center gap-1 font-semibold">
          <Star className="h-4 w-4 text-rust" aria-hidden />
          {formatNumber(project.stars)}
        </p>
        <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          <TrendingUp className="h-4 w-4" aria-hidden />
          {t('trending.growth', { count: formatCompact(item.growth) })}
          {item.rate !== null && (
            <span className="text-zinc-400 dark:text-zinc-500">
              ({t('trending.rate', { rate: item.rate.toFixed(1) })})
            </span>
          )}
        </p>
      </div>
      <a
        href={project.github_url}
        target="_blank"
        rel="noreferrer"
        aria-label={`${project.full_name} on GitHub`}
        className="shrink-0 rounded-md p-1 text-zinc-400 transition hover:text-rust"
      >
        <GithubIcon className="h-5 w-5" />
      </a>
    </li>
  );
}

export default function Trending() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<PeriodDays>(7);
  useSeo(t('trending.title'), t('trending.description'));

  const growth = useMemo(
    () => computeGrowth(allProjects, starHistory, period),
    [period],
  );
  const ranked = useMemo(
    () => (growth ? [...growth].sort((a, b) => b.growth - a.growth).slice(0, 20) : []),
    [growth],
  );
  const fastest = useMemo(
    () =>
      growth
        ? [...growth]
            .filter((g) => g.rate !== null && g.growth > 0)
            .sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))
            .slice(0, 6)
        : [],
    [growth],
  );
  const newProjects = useMemo(
    () => [...allProjects].sort((a, b) => b.added_at.localeCompare(a.added_at)).slice(0, 6),
    [],
  );
  const mostActive = useMemo(
    () =>
      [...allProjects]
        .sort((a, b) => (b.pushed_at ?? '').localeCompare(a.pushed_at ?? ''))
        .slice(0, 6),
    [],
  );

  return (
    <PageContainer>
      <div className="py-10">
        <h1 className="text-3xl font-bold tracking-tight">{t('trending.heading')}</h1>
        <p className="mt-2 max-w-2xl text-zinc-500 dark:text-zinc-400">
          {t('trending.subtitle')}
        </p>
      </div>

      <div className="mb-6 inline-flex rounded-xl border border-zinc-300 p-1 dark:border-zinc-700" role="tablist" aria-label={t('trending.heading')}>
        {PERIODS.map(({ days, key }) => (
          <button
            key={days}
            type="button"
            role="tab"
            aria-selected={period === days}
            onClick={() => setPeriod(days)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              period === days
                ? 'bg-rust text-white'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {t(`trending.${key}`)}
          </button>
        ))}
      </div>

      {growth === null ? (
        <AccumulatingNotice
          title={t('trending.accumulating')}
          detail={t('trending.accumulatingDetail', {
            days: period,
            snapshots: starHistory.length,
          })}
        />
      ) : ranked.length === 0 ? (
        <EmptyState message={t('trending.empty')} />
      ) : (
        <ol className="space-y-3">
          {ranked.map((item, i) => (
            <GrowthRow key={item.project.id} item={item} rank={i + 1} />
          ))}
        </ol>
      )}

      {fastest.length > 0 && (
        <section className="mt-14">
          <SectionHeading title={t('trending.fastestGrowing')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fastest.map((g, i) => (
              <Reveal key={g.project.id} delay={(i % 3) * 70} className="h-full">
              <ProjectCard
                key={g.project.id}
                project={g.project}
                growth={{ growth: g.growth, rate: g.rate }}
              />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section className="mt-14">
        <SectionHeading title={t('trending.newProjects')} />
        {newProjects.length === 0 ? (
          <EmptyState message={t('trending.empty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {newProjects.map((p, i) => (
              <Reveal key={p.id} delay={(i % 3) * 70} className="h-full">
                <ProjectCard project={p} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="mt-14">
        <SectionHeading title={t('trending.mostActive')} />
        {mostActive.length === 0 ? (
          <EmptyState message={t('trending.empty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mostActive.map((p, i) => (
              <Reveal key={p.id} delay={(i % 3) * 70} className="h-full">
                <ProjectCard project={p} />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
