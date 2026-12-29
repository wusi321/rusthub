import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight } from 'lucide-react';
import { allProjects } from '../data/repository';
import { categoryName } from '../lib/categories';
import { formatDate, formatNumber } from '../lib/format';
import { useSeo } from '../lib/seo';
import { useLang } from '../components/ProjectCard';
import { EmptyState, PageContainer, inputClass, labelClass } from '../components/ui';
import type { Project } from '../types';

export default function Compare() {
  const { t } = useTranslation();
  const lang = useLang();
  const [params, setParams] = useSearchParams();
  useSeo(t('compare.title'), t('compare.description'));

  const sorted = useMemo(
    () => [...allProjects].sort((a, b) => b.stars - a.stars),
    [],
  );
  const a = allProjects.find((p) => p.slug === params.get('a'));
  const b = allProjects.find((p) => p.slug === params.get('b'));

  const setSide = (side: 'a' | 'b', slug: string) => {
    const next = new URLSearchParams(params);
    if (slug) next.set(side, slug);
    else next.delete(side);
    setParams(next, { replace: true });
  };

  const selector = (side: 'a' | 'b', label: string, value: string) => (
    <div className="flex-1">
      <label className={labelClass} htmlFor={`compare-${side}`}>
        {label}
      </label>
      <select
        id={`compare-${side}`}
        className={inputClass}
        value={value}
        onChange={(e) => setSide(side, e.target.value)}
      >
        <option value="">{t('compare.selectPlaceholder')}</option>
        {sorted.map((p) => (
          <option key={p.id} value={p.slug}>
            {p.name} ({p.full_name})
          </option>
        ))}
      </select>
    </div>
  );

  const rows: { label: string; render: (p: Project) => ReactNode }[] = [
    { label: t('compare.description'), render: (p) => p.description ?? '—' },
    { label: t('compare.language'), render: (p) => p.language ?? '—' },
    { label: t('compare.stars'), render: (p) => formatNumber(p.stars) },
    { label: t('compare.forks'), render: (p) => formatNumber(p.forks) },
    { label: t('compare.openIssues'), render: (p) => formatNumber(p.open_issues) },
    { label: t('compare.license'), render: (p) => p.license ?? '—' },
    {
      label: t('compare.platforms'),
      render: (p) =>
        p.platforms.length > 0
          ? p.platforms.map((x) => t(`platforms.${x}`, { defaultValue: x })).join(', ')
          : '—',
    },
    { label: t('compare.status'), render: (p) => t(`status.${p.status}`) },
    { label: t('compare.type'), render: (p) => t(`types.${p.project_type}`) },
    { label: t('compare.rustUsage'), render: (p) => t(`rustUsage.${p.rust_usage}`) },
    {
      label: t('compare.category'),
      render: (p) => p.category.map((c) => categoryName(c, lang)).join(', ') || '—',
    },
    { label: t('compare.created'), render: (p) => formatDate(p.created_at, lang) },
    { label: t('compare.lastPush'), render: (p) => formatDate(p.pushed_at, lang) },
    {
      label: t('compare.latestRelease'),
      render: (p) =>
        p.latest_release ? (
          <a
            href={p.latest_release.html_url}
            target="_blank"
            rel="noreferrer"
            className="text-rust hover:underline"
          >
            {p.latest_release.tag_name}
            {p.latest_release.published_at &&
              ` · ${formatDate(p.latest_release.published_at, lang)}`}
          </a>
        ) : (
          '—'
        ),
    },
    {
      label: t('compare.replaces'),
      render: (p) => (p.replaces.length > 0 ? p.replaces.join(', ') : '—'),
    },
    {
      label: t('compare.verified'),
      render: (p) => (p.verified ? t('compare.yes') : t('compare.no')),
    },
  ];

  const headerCell = (p: Project) => (
    <Link to={`/${lang}/project/${p.slug}`} className="transition hover:text-rust">
      <span className="text-lg font-bold">{p.name}</span>
      <span className="block font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
        {p.full_name}
      </span>
    </Link>
  );

  return (
    <PageContainer>
      <div className="py-10">
        <h1 className="text-3xl font-bold tracking-tight">{t('compare.heading')}</h1>
        <p className="mt-2 max-w-2xl text-zinc-500 dark:text-zinc-400">
          {t('compare.subtitle')}
        </p>
      </div>

      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-end">
        {selector('a', t('compare.selectA'), a?.slug ?? '')}
        <ArrowLeftRight
          className="mx-auto h-5 w-5 shrink-0 text-rust sm:mb-2.5"
          aria-hidden
        />
        {selector('b', t('compare.selectB'), b?.slug ?? '')}
      </div>

      <div className="mt-8">
        {a && b ? (
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th scope="col" className="w-44 px-5 py-4 font-medium text-zinc-500 dark:text-zinc-400">
                    {t('compare.field')}
                  </th>
                  <th scope="col" className="px-5 py-4">{headerCell(a)}</th>
                  <th scope="col" className="px-5 py-4">{headerCell(b)}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th
                      scope="row"
                      className="px-5 py-3 align-top font-medium text-zinc-500 dark:text-zinc-400"
                    >
                      {row.label}
                    </th>
                    <td className="px-5 py-3 align-top">{row.render(a)}</td>
                    <td className="px-5 py-3 align-top">{row.render(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState message={t('compare.pickTwo')} />
        )}
      </div>
    </PageContainer>
  );
}
