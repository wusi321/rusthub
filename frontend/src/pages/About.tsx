import { useTranslation } from 'react-i18next';
import { useSeo } from '../lib/seo';
import { PageContainer } from '../components/ui';

const SECTIONS = ['goal', 'source', 'update', 'rules', 'accuracy', 'contribute'] as const;

export default function About() {
  const { t } = useTranslation();
  useSeo(t('about.title'), t('about.description'));

  return (
    <PageContainer>
      <div className="mx-auto max-w-3xl py-10">
        <h1 className="text-3xl font-bold tracking-tight">{t('about.heading')}</h1>
        <p className="mt-3 text-lg text-zinc-500 dark:text-zinc-400">
          {t('site.slogan')}
        </p>
        {SECTIONS.map((key) => (
          <section key={key} className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">
              {t(`about.${key}Title`)}
            </h2>
            <p className="mt-2 leading-relaxed text-zinc-600 dark:text-zinc-300">
              {t(`about.${key}`)}
            </p>
          </section>
        ))}
      </div>
    </PageContainer>
  );
}
