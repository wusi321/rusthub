export type ProjectType =
  | 'rewrite'
  | 'alternative'
  | 'new'
  | 'port'
  | 'rust-core'
  | 'unknown';

export type RustUsage = 'pure-rust' | 'rust-core' | 'mixed' | 'unknown';

export type ProjectStatus =
  | 'active'
  | 'maintenance'
  | 'inactive'
  | 'archived'
  | 'unknown';

export interface LatestRelease {
  tag_name: string;
  published_at: string | null;
  html_url: string;
}

export interface Project {
  id: string;
  slug: string;
  name: string;
  full_name: string;
  description: string | null;
  homepage: string | null;
  github_url: string;
  language: string | null;
  /** Top-level category ids, e.g. "terminal-cli". */
  category: string[];
  /** Subcategory ids within the top-level categories. */
  subcategory: string[];
  project_type: ProjectType;
  rust_usage: RustUsage;
  /** Names of the traditional software this project replaces/rewrites. */
  replaces: string[];
  stars: number;
  forks: number;
  open_issues: number;
  watchers: number | null;
  license: string | null;
  platforms: string[];
  topics: string[];
  created_at: string | null;
  pushed_at: string | null;
  updated_at: string | null;
  latest_release: LatestRelease | null;
  status: ProjectStatus;
  verified: boolean;
  added_at: string;
  review_status: string;
  data_source: string;
  last_fetched_at: string | null;
}

export interface LocalizedText {
  en: string;
  zh: string;
}

export interface Subcategory {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
}

export interface Category {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  subcategories: Subcategory[];
}

export interface Statistics {
  generated_at: string | null;
  total_projects: number;
  total_stars: number;
  total_forks: number;
  active_projects: number;
  new_this_week: number;
  by_category: Record<string, number>;
  by_type: Record<string, number>;
  by_license: Record<string, number>;
}

export interface HistoryEntry {
  id: string;
  full_name: string;
  stars: number;
  forks: number;
  open_issues: number;
}

export interface HistorySnapshot {
  date: string; // YYYY-MM-DD
  projects: HistoryEntry[];
}

export type Lang = 'en' | 'zh';

export interface Contributor {
  login: string;
  name: string;
  avatar_url: string;
  profile_url: string;
  role: LocalizedText;
  contributions: LocalizedText[];
  joined: string; // YYYY-MM-DD
}

export interface Acknowledgement {
  name: string;
  note: LocalizedText;
}

export interface ContributorsData {
  contributors: Contributor[];
  acknowledgements: Acknowledgement[];
}
