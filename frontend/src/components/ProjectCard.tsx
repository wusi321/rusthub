import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, GitFork, Star } from 'lucide-react';
import type { Lang, Project } from '../types';
import { categoryName } from '../lib/categories';
import { formatCompact, formatRelative } from '../lib/format';
import { Badge, GithubIcon, StatusBadge, TypeBadge } from './ui';

export function useLang(): Lang {
  const { lang } = useParams();
  return lang === 'zh' ? 'zh' : 'en';
}

export default function ProjectCard({
  project,
  growth,
}: {
  project: Project;
  /** Optional star-growth figure shown on trending surfaces. */
  growth?: { growth: number; rate: number | null };
}) {
  const { t } = useTranslation();
  const lang = useLang();
  return (
    <article className="group flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-rust/60 hover:shadow-lg hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/60">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">
            <Link
              to={`/${lang}/project/${project.slug}`}
              className="transition hover:text-rust"
            >
              {project.name}
            </Link>
            {project.verified && (
              <BadgeCheck
                className="ml-1.5 inline h-4 w-4 align-[-2px] text-rust"
                aria-label={t('project.verified')}
              />
            )}
          </h3>
          <p className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {project.full_name}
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
      </div>

      <p className="mt-3 line-clamp-3 flex-1 text-sm text-zinc-600 dark:text-zinc-300">
        {project.description ?? '—'}
      </p>

      {project.replaces.length > 0 && (
        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          {t('project.replaces')}:{' '}
          <span className="font-medium text-zinc-700 dark:text-zinc-200">
            {project.replaces.join(', ')}
          </span>
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <TypeBadge type={project.project_type} />
        <StatusBadge status={project.status} />
        {project.category.slice(0, 2).map((c) => (
          <Link key={c} to={`/${lang}/explore?category=${encodeURIComponent(c)}`}>
            <Badge>{categoryName(c, lang)}</Badge>
          </Link>
        ))}
        {project.license && <Badge>{project.license}</Badge>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1 font-mono tabular-nums" title={t('common.stars')}>
          <Star className="h-4 w-4 text-rust transition-transform duration-300 group-hover:scale-125" aria-hidden />
          {formatCompact(project.stars)}
        </span>
        <span className="inline-flex items-center gap-1 font-mono tabular-nums" title={t('common.forks')}>
          <GitFork className="h-4 w-4" aria-hidden />
          {formatCompact(project.forks)}
        </span>
        {growth && (
          <span className="font-medium text-emerald-600 dark:text-emerald-400">
            {t('trending.growth', { count: formatCompact(growth.growth) })}
            {growth.rate !== null &&
              ` (${t('trending.rate', { rate: growth.rate.toFixed(1) })})`}
          </span>
        )}
        <span className="ml-auto text-xs">
          {t('common.updatedAgo', { time: formatRelative(project.pushed_at, lang) })}
        </span>
      </div>
    </article>
  );
}
