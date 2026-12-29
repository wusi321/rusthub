import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  FolderSearch,
  GitPullRequestArrow,
  ListChecks,
  Radar,
  Send,
  Tags,
} from 'lucide-react';
import { siteContributors } from '../data/repository';
import { formatDate } from '../lib/format';
import { Reveal } from '../lib/motion';
import { useSeo } from '../lib/seo';
import { useLang } from '../components/ProjectCard';
import { GithubIcon, PageContainer, SectionHeading } from '../components/ui';

const REPO = 'https://github.com/wusi321/rusthub';

const PATHS = [
  { key: 'submit', icon: Send, href: `${REPO}/issues/new` },
  { key: 'review', icon: ListChecks, href: `${REPO}/issues` },
  { key: 'curate', icon: Tags, href: `${REPO}/issues/new` },
  { key: 'code', icon: Code2, href: `${REPO}/blob/main/docs/CONTRIBUTING.md` },
] as const;

const FLOW = [
  { key: 'discover', icon: FolderSearch },
  { key: 'review', icon: CheckCircle2 },
  { key: 'publish', icon: Radar },
] as const;

export default function Contributors() {
  const { t } = useTranslation();
  const lang = useLang();
  useSeo(t('contributors.title'), t('contributors.description'));
  const { contributors, acknowledgements } = siteContributors;

  return (
    <PageContainer>
      <section className="py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('contributors.heading')}
        </h1>
        <p className="mt-3 max-w-2xl text-zinc-500 dark:text-zinc-400">
          {t('contributors.subtitle')}
        </p>
      </section>

      <section aria-label={t('contributors.heading')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contributors.map((c, i) => (
            <Reveal key={c.login} delay={Math.min(i, 5) * 70}>
              <article className="group flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-rust/50 hover:shadow-lg hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/50">
                <div className="flex items-center gap-4">
                  <img
                    src={c.avatar_url}
                    alt={c.name}
                    loading="lazy"
                    width={56}
                    height={56}
                    className="h-14 w-14 rounded-full border border-zinc-200 object-cover transition duration-300 group-hover:scale-105 dark:border-zinc-700"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{c.name}</h2>
                    <p className="text-sm font-medium text-rust">
                      {c.role[lang] || c.role.en}
                    </p>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">
                      {t('contributors.joined', {
                        date: formatDate(c.joined, lang),
                      })}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 flex-1 space-y-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                  {c.contributions.map((item) => (
                    <li key={item.en} className="flex gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-rust"
                        aria-hidden
                      />
                      <span>{item[lang] || item.en}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href={c.profile_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-rust dark:text-zinc-300"
                >
                  <GithubIcon className="h-4 w-4" />@{c.login}
                </a>
              </article>
            </Reveal>
          ))}
        </div>

        {acknowledgements.length > 0 && (
          <Reveal className="mt-6">
            <div className="rounded-xl border border-dashed border-zinc-300 px-5 py-4 dark:border-zinc-700">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {t('contributors.acknowledgements')}
              </h2>
              {acknowledgements.map((a) => (
                <p
                  key={a.name}
                  className="mt-2 text-sm text-zinc-500 dark:text-zinc-400"
                >
                  <span className="font-medium text-zinc-700 dark:text-zinc-200">
                    {a.name}
                  </span>{' '}
                  — {a.note[lang] || a.note.en}
                </p>
              ))}
            </div>
          </Reveal>
        )}
      </section>

      <section className="mt-16">
        <SectionHeading
          title={t('contributors.howTitle')}
          subtitle={t('contributors.howSubtitle')}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PATHS.map(({ key, icon: Icon, href }, i) => (
            <Reveal key={key} delay={i * 70}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="group flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-rust/50 hover:shadow-lg hover:shadow-rust/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rust/50"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-rust transition duration-300 group-hover:bg-rust group-hover:text-white dark:bg-orange-950/60">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold">
                  {t(`contributors.paths.${key}.title`)}
                </h3>
                <p className="mt-1.5 flex-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {t(`contributors.paths.${key}.body`)}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-rust">
                  {key === 'code'
                    ? t('contributors.readGuide')
                    : t('contributors.openIssue')}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden
                  />
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <SectionHeading title={t('contributors.flowTitle')} />
        <ol className="grid gap-4 md:grid-cols-3">
          {FLOW.map(({ key, icon: Icon }, i) => (
            <Reveal key={key} delay={i * 90} as="li">
              <div className="relative h-full rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rust font-mono text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <Icon className="h-5 w-5 text-rust" aria-hidden />
                  <h3 className="font-semibold">
                    {t(`contributors.flow.${key}.title`)}
                  </h3>
                </div>
                <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                  {t(`contributors.flow.${key}.body`)}
                </p>
                {i < FLOW.length - 1 && (
                  <ArrowRight
                    className="absolute -right-3.5 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-zinc-300 dark:text-zinc-600 md:block"
                    aria-hidden
                  />
                )}
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal className="mt-16">
        <section className="rounded-2xl border border-rust/30 bg-orange-50/60 px-6 py-10 text-center dark:border-rust/25 dark:bg-orange-950/20">
          <GitPullRequestArrow
            className="mx-auto h-8 w-8 text-rust"
            aria-hidden
          />
          <h2 className="mt-4 text-2xl font-bold tracking-tight">
            {t('contributors.ctaTitle')}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-600 dark:text-zinc-300">
            {t('contributors.ctaBody')}
          </p>
          <a
            href={`${REPO}/blob/main/docs/CONTRIBUTING.md`}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rust px-5 py-3 text-sm font-medium text-white transition duration-300 hover:-translate-y-0.5 hover:bg-rust-dark hover:shadow-lg hover:shadow-rust/25"
          >
            {t('contributors.ctaButton')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </section>
      </Reveal>
    </PageContainer>
  );
}
