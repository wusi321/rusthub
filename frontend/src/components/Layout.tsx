import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, Moon, Radar, Search, Sun, X } from 'lucide-react';
import { GithubIcon } from './ui';
import { useTheme } from '../lib/theme';
import { useLang } from './ProjectCard';
import type { Lang } from '../types';

const NAV = [
  { key: 'home', path: '' },
  { key: 'explore', path: '/explore' },
  { key: 'trending', path: '/trending' },
  { key: 'rankings', path: '/rankings' },
  { key: 'categories', path: '/categories' },
  { key: 'compare', path: '/compare' },
  { key: 'contributors', path: '/contributors' },
  { key: 'about', path: '/about' },
] as const;

function Header() {
  const { t } = useTranslation();
  const lang = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggle } = useTheme();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(`/${lang}/explore${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };

  const switchLang = (next: Lang) => {
    if (next === lang) return;
    const rest = location.pathname.replace(/^\/(en|zh)/, '');
    navigate(`/${next}${rest}${location.search}`);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200 ${
      isActive
        ? 'nav-link-active text-rust'
        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to={`/${lang}`} className="group flex shrink-0 items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rust text-white transition-transform duration-300 group-hover:rotate-[20deg]">
            <Radar className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Rust<span className="text-rust">Radar</span>
          </span>
        </Link>

        <nav className="ml-2 hidden items-center lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <NavLink
              key={item.key}
              to={`/${lang}${item.path}`}
              end={item.path === ''}
              className={navLinkClass}
            >
              {t(`nav.${item.key}`)}
            </NavLink>
          ))}
        </nav>

        <form onSubmit={onSearch} className="relative ml-auto hidden min-w-0 flex-1 max-w-xs md:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('nav.searchPlaceholder')}
            aria-label={t('nav.searchPlaceholder')}
            className="w-full rounded-lg border border-zinc-300 bg-zinc-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-rust focus:ring-2 focus:ring-rust/30 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
          <div className="flex rounded-lg border border-zinc-300 p-0.5 text-xs font-medium dark:border-zinc-700" role="group" aria-label="Language">
            {(['en', 'zh'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => switchLang(l)}
                aria-pressed={lang === l}
                className={`rounded-md px-2 py-1 transition ${
                  lang === l
                    ? 'bg-rust text-white'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {l === 'en' ? 'EN' : '中文'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={t('nav.toggleTheme')}
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-rust dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t('nav.menu')}
            aria-expanded={menuOpen}
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="page-enter border-t border-zinc-200 px-4 py-3 dark:border-zinc-800 lg:hidden" aria-label="Mobile">
          <form onSubmit={onSearch} className="relative mb-2 md:hidden">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              aria-label={t('nav.searchPlaceholder')}
              className="w-full rounded-lg border border-zinc-300 bg-zinc-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-rust dark:border-zinc-700 dark:bg-zinc-900"
            />
          </form>
          <div className="flex flex-col">
            {NAV.map((item) => (
              <NavLink
                key={item.key}
                to={`/${lang}${item.path}`}
                end={item.path === ''}
                className={navLinkClass}
              >
                {t(`nav.${item.key}`)}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { t } = useTranslation();
  const lang = useLang();
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="flex items-center gap-2 font-bold">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-rust text-white">
              <Radar className="h-4 w-4" aria-hidden />
            </span>
            Rust<span className="-ml-2 text-rust">Radar</span>
          </p>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            {t('common.footerTagline')}
          </p>
        </div>
        <nav className="flex flex-col gap-2 text-sm" aria-label="Footer">
          {NAV.map((item) => (
            <Link
              key={item.key}
              to={`/${lang}${item.path}`}
              className="text-zinc-500 transition hover:text-rust dark:text-zinc-400"
            >
              {t(`nav.${item.key}`)}
            </Link>
          ))}
        </nav>
        <div className="text-sm text-zinc-500 dark:text-zinc-400">
          <p>{t('common.footerData')}</p>
          <p className="mt-2">{t('common.footerBuilt')}</p>
          <a
            href="https://github.com/wusi321/rusthub"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 font-medium text-zinc-600 transition hover:text-rust dark:text-zinc-300"
          >
            <GithubIcon className="h-4 w-4" aria-hidden /> GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">
        {/* Keyed by pathname so each navigation replays the enter animation. */}
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </div>
      <Footer />
    </div>
  );
}
