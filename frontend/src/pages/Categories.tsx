import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Star } from 'lucide-react';
import { allProjects, siteStatistics } from '../data/repository';
import { categories, categoryIcon } from '../lib/categories';
import { formatCompact, formatNumber } from '../lib/format';
import { useSeo } from '../lib/seo';
import { useLang } from '../components/ProjectCard';
import { Reveal } from '../lib/motion';
import { Badge, PageContainer } from '../components/ui';
import type { Project } from '../types';

export default function Categories() {
  const { t } = useTranslation();
  const lang = useLang();
  useSeo(t('categories.title'), t('categories.description'));

  const byCategory = useMemo(() => {
    const map = new Map<string, Project[]>();
    for (const p of allProjects) {
      for (const c of p.category) {
        const list = map.get(c) ?? [];
        list.push(p);
        map.set(c, list);
      }
    }
    return map;
  }, []);

  return (
    <PageContainer>
      <div className="py-10">
        <h1 className="text-3xl font-bold tracking-tight">{t('categories.heading')}</h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">{t('categories.subtitle')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {categories.map((cat, i) => {
          const Icon = categoryIcon(cat.id);
          const projects = byCategory.get(cat.id) ?? [];
          const count = siteStatistics.by_category[cat.id] ?? projects.length;
          const popular = [...projects].sort((a, b) => b.stars - a.stars)[0];
          const latest = [...projects].sort((a, b) =>
            b.added_at.localeCompare(a.added_at),
          )[0];
          const description = cat.description[lang] || cat.description.en;
          return (
            <Reveal key={cat.id} delay={(i % 2) * 80} className="h-full">
            <article className="group flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-rust/50 hover:shadow-lg hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/50">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-rust transition duration-300 group-hover:bg-rust group-hover:text-white dark:bg-orange-950/60">
                    <Icon className="h-6 w-6" aria-hidden />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold">{cat.name[lang] || cat.name.en}</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {t('categories.projectsCount', { count: formatNumber(count) })}
                    </p>
                  </div>
                </div>
                <Link
                  to={`/${lang}/explore?category=${encodeURIComponent(cat.id)}`}
                  aria-label={`${t('categories.browse')}: ${cat.name[lang] || cat.name.en}`}
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-rust hover:underline"
                >
                  {t('categories.browse')}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>

              {description && (
                <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{description}</p>
              )}

              {cat.subcategories.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {cat.subcategories.map((sub) => (
                    <Link
                      key={sub.id}
                      to={`/${lang}/explore?category=${encodeURIComponent(cat.id)}&subcategory=${encodeURIComponent(sub.id)}`}
                    >
                      <Badge>{sub.name[lang] || sub.name.en}</Badge>
                    </Link>
                  ))}
                </div>
              )}

              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-zinc-100 pt-4 text-sm dark:border-zinc-800">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                    {t('categories.popular')}
                  </dt>
                  <dd className="mt-1">
                    {popular ? (
                      <Link
                        to={`/${lang}/project/${popular.slug}`}
                        className="font-medium transition hover:text-rust"
                      >
                        {popular.name}
                        <span className="ml-1.5 inline-flex items-center gap-0.5 text-zinc-500 dark:text-zinc-400">
                          <Star className="h-3.5 w-3.5 text-rust" aria-hidden />
                          {formatCompact(popular.stars)}
                        </span>
                      </Link>
                    ) : (
                      <span className="text-zinc-400">{t('categories.none')}</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                    {t('categories.latest')}
                  </dt>
                  <dd className="mt-1">
                    {latest ? (
                      <Link
                        to={`/${lang}/project/${latest.slug}`}
                        className="font-medium transition hover:text-rust"
                      >
                        {latest.name}
                      </Link>
                    ) : (
                      <span className="text-zinc-400">{t('categories.none')}</span>
                    )}
                  </dd>
                </div>
              </dl>
            </article>
            </Reveal>
          );
        })}
      </div>
    </PageContainer>
  );
}
