import { useEffect } from 'react';
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import i18n from './i18n';
import Layout from './components/Layout';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Trending from './pages/Trending';
import Rankings from './pages/Rankings';
import Categories from './pages/Categories';
import ProjectDetail from './pages/ProjectDetail';
import Compare from './pages/Compare';
import About from './pages/About';
import Contributors from './pages/Contributors';
import { EmptyState, PageContainer } from './components/ui';
import { useSeo } from './lib/seo';

function LangLayout() {
  const { lang } = useParams();
  const location = useLocation();

  useEffect(() => {
    if (lang === 'en' || lang === 'zh') {
      void i18n.changeLanguage(lang);
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    }
  }, [lang]);

  if (lang !== 'en' && lang !== 'zh') {
    // Unknown first segment (e.g. /explore without a language): prefix /en.
    return <Navigate to={`/en${location.pathname}${location.search}`} replace />;
  }
  return <Layout />;
}

function NotFound() {
  const { t } = useTranslation();
  const { lang } = useParams();
  useSeo(t('common.notFoundTitle'), t('common.notFound'));
  return (
    <PageContainer>
      <div className="py-16">
        <EmptyState message={t('common.notFound')} />
        <p className="mt-6 text-center">
          <Link
            to={`/${lang === 'zh' ? 'zh' : 'en'}`}
            className="font-medium text-rust hover:underline"
          >
            {t('common.goHome')}
          </Link>
        </p>
      </div>
    </PageContainer>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/en" replace />} />
      <Route path="/:lang" element={<LangLayout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="trending" element={<Trending />} />
        <Route path="rankings" element={<Rankings />} />
        <Route path="categories" element={<Categories />} />
        <Route path="project/:slug" element={<ProjectDetail />} />
        <Route path="compare" element={<Compare />} />
        <Route path="about" element={<About />} />
        <Route path="contributors" element={<Contributors />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="*" element={<Navigate to="/en" replace />} />
    </Routes>
  );
}
