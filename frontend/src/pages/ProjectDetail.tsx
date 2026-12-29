import { Suspense, lazy, useMemo, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowLeftRight,
  BadgeCheck,
  CircleDot,
  Eye,
  GitFork,
  Globe,
  Star,
} from 'lucide-react';
import { allProjects, starHistory } from '../data/repository';
import { categoryName, subcategoryName } from '../lib/categories';
import { starSeries } from '../lib/trending';
import { formatDate, formatNumber, formatRelative } from '../lib/format';
import { useSeo } from '../lib/seo';
import ProjectCard, { useLang } from '../components/ProjectCard';
import {
  AccumulatingNotice,
  Badge,
  EmptyState,
  GithubIcon,
  PageContainer,
  SectionHeading,
  StatusBadge,
  TypeBadge,
} from '../components/ui';

const StarChart = lazy(() => import('../components/StarChart'));

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="text-right text-sm font-medium">{children}</dd>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function ProjectDetail() {
  const { t } = useTranslation();
  const lang = useLang();
  const { slug } = useParams();
  const project = allProjects.find((p) => p.slug === slug);

  useSeo(
    project
      ? `${project.name} ${t('project.titleSuffix')}`
      : t('project.notFound'),
    project?.description ?? t('home.description'),
  );

  const series = useMemo(
    () => (project ? starSeries(project, starHistory) : []),
    [project],
  );
  const related = useMemo(() => {
    if (!project) return [];
    return allProjects
      .filter(
        (p) =>
          p.id !== project.id &&
          p.category.some((c) => project.category.includes(c)),
      )
      .sort((a, b) => b.stars - a.stars)
      .slice(0, 4);
  }, [project]);
  const sameReplacement = useMemo(() => {
    if (!project || project.replaces.length === 0) return [];
    const targets = new Set(project.replaces.map((r) => r.toLowerCase()));
    return allProjects.filter(
      (p) =>
        p.id !== project.id &&
        p.replaces.some((r) => targets.has(r.toLowerCase())),
    );
  }, [project]);

  if (!project) {
    return (
      <PageContainer>
        <div className="py-12">
          <EmptyState message={`${t('project.notFound')} — ${t('project.notFoundDetail')}`} />
          <p className="mt-6 text-center">
            <Link to={`/${lang}/explore`} className="font-medium text-rust hover:underline">
              {t('project.backToExplore')}
            </Link>
          </p>
        </div>
      </PageContainer>
    );
  }

  const statCards = [
    { icon: Star, label: t('project.stars'), value: formatNumber(project.stars) },
    { icon: GitFork, label: t('project.forks'), value: formatNumber(project.forks) },
    { icon: CircleDot, label: t('project.openIssues'), value: formatNumber(project.open_issues) },
    {
      icon: Eye,
      label: t('project.watchers'),
      value: project.watchers === null ? '—' : formatNumber(project.watchers),
    },
  ];

  return (
    <PageContainer>
      <div className="py-8">
        <Link
          to={`/${lang}/explore`}
          className="inline-flex items-center gap-1 text-sm text-zinc-500 transition hover:text-rust dark:text-zinc-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {t('project.backToExplore')}
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="type-page-title flex flex-wrap items-center gap-2">
              {project.name}
              {project.verified && (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-rust">
                  <BadgeCheck className="h-5 w-5" aria-hidden />
                  {t('project.verified')}
                </span>
              )}
            </h1>
            <p className="mt-1 font-mono text-sm text-zinc-500 dark:text-zinc-400">
              {project.full_name}
            </p>
            {project.description && (
              <p className="mt-3 max-w-3xl text-zinc-600 dark:text-zinc-300">
                {project.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <TypeBadge type={project.project_type} />
              <StatusBadge status={project.status} />
              <Badge>{t(`rustUsage.${project.rust_usage}`)}</Badge>
              {project.category.map((c) => (
                <Link key={c} to={`/${lang}/explore?category=${encodeURIComponent(c)}`}>
                  <Badge>{categoryName(c, lang)}</Badge>
                </Link>
              ))}
              {project.subcategory.map((s) => (
                <Badge key={s}>{subcategoryName(s, lang)}</Badge>
              ))}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <a
              href={project.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-rust px-4 py-2 text-sm font-medium text-white transition hover:bg-rust-dark"
            >
              <GithubIcon className="h-4 w-4" aria-hidden /> GitHub
            </a>
            {project.homepage && (
              <a
                href={project.homepage}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:border-rust dark:border-zinc-700"
              >
                <Globe className="h-4 w-4" aria-hidden /> {t('project.homepage')}
              </a>
            )}
            <Link
              to={`/${lang}/compare?a=${encodeURIComponent(project.slug)}`}
              className="inline-flex items-center gap-2 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:border-rust dark:border-zinc-700"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden /> {t('project.compareWith')}
            </Link>
          </div>
        </div>
      </div>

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
              className={`type-number mt-2 ${i === 0 ? 'text-3xl font-semibold text-rust' : 'text-2xl font-semibold'}`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title={t('project.basicInfo')}>
          <dl className="divide-y divide-zinc-100 dark:divide-zinc-800">
            <InfoRow label={t('project.type')}>{t(`types.${project.project_type}`)}</InfoRow>
            <InfoRow label={t('project.rustUsage')}>{t(`rustUsage.${project.rust_usage}`)}</InfoRow>
            <InfoRow label={t('project.category')}>
              {project.category.map((c) => categoryName(c, lang)).join(', ') || '—'}
            </InfoRow>
            <InfoRow label={t('project.status')}>{t(`status.${project.status}`)}</InfoRow>
            <InfoRow label={t('project.addedAt')}>
              {formatDate(project.added_at, lang)} ({formatRelative(project.added_at, lang)})
            </InfoRow>
          </dl>
          {project.topics.length > 0 && (
            <div className="mt-3">
              <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">
                {t('project.topics')}
              </p>
              <div className="flex flex-wrap gap-2">
                {project.topics.map((topic) => (
                  <Link
                    key={topic}
                    to={`/${lang}/explore?q=${encodeURIComponent(topic)}`}
                  >
                    <Badge>{topic}</Badge>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card title={t('project.techInfo')}>
          <dl className="divide-y divide-zinc-100 dark:divide-zinc-800">
            <InfoRow label={t('project.language')}>{project.language ?? t('project.unknown')}</InfoRow>
            <InfoRow label={t('project.license')}>{project.license ?? t('project.unknown')}</InfoRow>
            <InfoRow label={t('project.platforms')}>
              {project.platforms.length > 0
                ? project.platforms
                    .map((p) => t(`platforms.${p}`, { defaultValue: p }))
                    .join(', ')
                : t('project.unknown')}
            </InfoRow>
            <InfoRow label={t('project.created')}>{formatDate(project.created_at, lang)}</InfoRow>
            <InfoRow label={t('project.lastPush')}>
              {formatDate(project.pushed_at, lang)} ({formatRelative(project.pushed_at, lang)})
            </InfoRow>
            <InfoRow label={t('project.updated')}>{formatDate(project.updated_at, lang)}</InfoRow>
            <InfoRow label={t('project.latestRelease')}>
              {project.latest_release ? (
                <a
                  href={project.latest_release.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-rust hover:underline"
                >
                  {project.latest_release.tag_name}
                  {project.latest_release.published_at &&
                    ` · ${formatDate(project.latest_release.published_at, lang)}`}
                </a>
              ) : (
                t('project.none')
              )}
            </InfoRow>
          </dl>
        </Card>
      </div>

      {project.replaces.length > 0 && (
        <div className="mt-6">
          <Card title={t('project.replacement')}>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">
              {t('project.replaces')}:{' '}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {project.replaces.join(', ')}
              </span>
            </p>
            {sameReplacement.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">
                  {t('project.alsoReplacedBy')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {sameReplacement.map((p) => (
                    <Link key={p.id} to={`/${lang}/project/${p.slug}`}>
                      <Badge tone="rust">{p.name}</Badge>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      <section className="mt-8">
        <SectionHeading title={t('project.activity')} />
        {series.length >= 2 ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <Suspense fallback={<p className="text-sm text-zinc-500">{t('common.loading')}</p>}>
              <StarChart data={series} />
            </Suspense>
          </div>
        ) : (
          <AccumulatingNotice
            title={t('trending.accumulating')}
            detail={
              series.length === 1
                ? `${t('project.chartAccumulating')} ${t('project.chartSingle', {
                    date: series[0].date,
                    stars: formatNumber(series[0].stars),
                  })}`
                : t('project.chartAccumulating')
            }
          />
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <SectionHeading title={t('project.related')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}
    </PageContainer>
  );
}
