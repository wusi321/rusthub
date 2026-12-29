import type {
  Category,
  ContributorsData,
  HistorySnapshot,
  Project,
  Statistics,
} from '../types';

/**
 * Data access layer.
 *
 * The frontend never talks to the GitHub API. All data is produced by the
 * collector into ../../data and bundled at build time. Pages depend only on
 * the ProjectRepository interface, so a future HTTP/PostgreSQL backend can
 * replace this implementation without touching page logic.
 *
 * import.meta.glob is used (instead of a static import) so the build also
 * succeeds before the collector has produced its first files, and so every
 * history snapshot under data/history/stars/ is picked up automatically.
 */
export interface ProjectRepository {
  getAll(): Promise<Project[]>;
  getById(id: string): Promise<Project | null>;
  getBySlug(slug: string): Promise<Project | null>;
  search(query: string): Promise<Project[]>;
  getByCategory(category: string): Promise<Project[]>;
  getCategories(): Promise<Category[]>;
  getStatistics(): Promise<Statistics>;
  getHistory(): Promise<HistorySnapshot[]>;
  getContributors(): Promise<ContributorsData>;
}

const projectModules = import.meta.glob<Project[]>(
  '../../../data/published/projects.json',
  { eager: true, import: 'default' },
);
const categoryModules = import.meta.glob<Category[]>(
  '../../../data/published/categories.json',
  { eager: true, import: 'default' },
);
const statisticsModules = import.meta.glob<Statistics>(
  '../../../data/published/statistics.json',
  { eager: true, import: 'default' },
);
const contributorModules = import.meta.glob<ContributorsData>(
  '../../../data/published/contributors.json',
  { eager: true, import: 'default' },
);
const historyModules = import.meta.glob<HistorySnapshot>(
  '../../../data/history/stars/*.json',
  { eager: true, import: 'default' },
);

function firstValue<T>(modules: Record<string, T>): T | undefined {
  const values = Object.values(modules);
  return values.length > 0 ? values[0] : undefined;
}

const projects: Project[] = firstValue(projectModules) ?? [];
const categories: Category[] = firstValue(categoryModules) ?? [];
const publishedStatistics = firstValue(statisticsModules);

const history: HistorySnapshot[] = Object.values(historyModules)
  .filter((s) => s && typeof s.date === 'string' && Array.isArray(s.projects))
  .sort((a, b) => a.date.localeCompare(b.date));

/** Fallback statistics derived from projects.json when statistics.json is absent. */
function computeStatistics(list: Project[]): Statistics {
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const byCategory: Record<string, number> = {};
  const byType: Record<string, number> = {};
  const byLicense: Record<string, number> = {};
  for (const p of list) {
    for (const c of p.category) byCategory[c] = (byCategory[c] ?? 0) + 1;
    byType[p.project_type] = (byType[p.project_type] ?? 0) + 1;
    if (p.license) byLicense[p.license] = (byLicense[p.license] ?? 0) + 1;
  }
  return {
    generated_at: null,
    total_projects: list.length,
    total_stars: list.reduce((sum, p) => sum + p.stars, 0),
    total_forks: list.reduce((sum, p) => sum + p.forks, 0),
    active_projects: list.filter((p) => p.status === 'active').length,
    new_this_week: list.filter(
      (p) => new Date(p.added_at).getTime() >= weekAgo,
    ).length,
    by_category: byCategory,
    by_type: byType,
    by_license: byLicense,
  };
}

const statistics: Statistics = publishedStatistics ?? computeStatistics(projects);

const contributorsData: ContributorsData = firstValue(contributorModules) ?? {
  contributors: [],
  acknowledgements: [],
};

export const repository: ProjectRepository = {
  async getAll() {
    return projects;
  },
  async getById(id) {
    return projects.find((p) => p.id === id) ?? null;
  },
  async getBySlug(slug) {
    return projects.find((p) => p.slug === slug) ?? null;
  },
  async search(query) {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => matchesQuery(p, q));
  },
  async getByCategory(category) {
    return projects.filter((p) => p.category.includes(category));
  },
  async getCategories() {
    return categories;
  },
  async getStatistics() {
    return statistics;
  },
  async getHistory() {
    return history;
  },
  async getContributors() {
    return contributorsData;
  },
};

export function matchesQuery(p: Project, q: string): boolean {
  const haystack = [
    p.name,
    p.full_name,
    p.description ?? '',
    p.language ?? '',
    ...p.topics,
    ...p.replaces,
    ...p.category,
  ]
    .join(' ')
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

/** Synchronous snapshots for render-time use (data is bundled, not fetched). */
export const allProjects = projects;
export const allCategories = categories;
export const siteStatistics = statistics;
export const starHistory = history;
export const siteContributors = contributorsData;
