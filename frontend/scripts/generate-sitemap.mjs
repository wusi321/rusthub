#!/usr/bin/env node
/**
 * Generate public/sitemap.xml from the published data files.
 *
 * Base URL: VITE_SITE_URL env var, default https://wusi321.github.io/rusthub
 * Data: ../../data/published/projects.json (project slugs) — optional; when
 * the collector has not produced it yet, only the static routes are emitted.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteUrl = (process.env.VITE_SITE_URL || 'https://wusi321.github.io/rusthub').replace(/\/$/, '');
const langs = ['en', 'zh'];
const staticPaths = ['', '/explore', '/trending', '/rankings', '/categories', '/compare', '/contributors', '/about'];

let slugs = [];
try {
  const raw = readFileSync(
    path.resolve(frontendDir, '../data/published/projects.json'),
    'utf8',
  );
  const projects = JSON.parse(raw);
  if (Array.isArray(projects)) {
    slugs = projects
      .map((p) => p && p.slug)
      .filter((s) => typeof s === 'string' && s.length > 0);
  }
} catch (err) {
  console.warn(`[sitemap] projects.json not readable (${err.message}); static routes only.`);
}

const today = new Date().toISOString().slice(0, 10);
const urls = [];
for (const lang of langs) {
  for (const p of staticPaths) {
    urls.push({ loc: `${siteUrl}/${lang}${p}`, priority: p === '' ? '1.0' : '0.8' });
  }
  for (const slug of slugs) {
    urls.push({ loc: `${siteUrl}/${lang}/project/${encodeURIComponent(slug)}`, priority: '0.6' });
  }
}

const escapeXml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(
    (u) =>
      `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`,
  ),
  '</urlset>',
  '',
].join('\n');

const outDir = path.join(frontendDir, 'public');
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, 'sitemap.xml'), xml);
console.log(`[sitemap] wrote ${urls.length} URLs (${slugs.length} projects x ${langs.length} languages) to public/sitemap.xml`);
