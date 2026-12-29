import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://wusi321.github.io/rusthub'
).replace(/\/$/, '');

function canonicalUrl(pathname: string): string {
  try {
    const base = new URL(SITE_URL);
    // When deployed under the base path (e.g. /rusthub/en/...), pathname
    // already contains it; avoid duplicating the prefix.
    if (base.pathname !== '/' && pathname.startsWith(base.pathname)) {
      return `${base.origin}${pathname}`;
    }
    return `${SITE_URL}${pathname}`;
  } catch {
    return `${SITE_URL}${pathname}`;
  }
}

function setMeta(selector: string, attr: string, key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

/** Per-page title / description / Open Graph / canonical. */
export function useSeo(title: string, description: string) {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = title;
    const url = canonicalUrl(pathname);
    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }, [title, description, pathname]);
}
