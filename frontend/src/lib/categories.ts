import {
  Bot,
  Cpu,
  Database,
  Globe,
  Monitor,
  Network,
  Shield,
  Terminal,
  Wrench,
  Cog,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react';
import { allCategories } from '../data/repository';
import type { Category, Lang } from '../types';

/**
 * Fallback definitions for the ten top-level categories, used only until the
 * collector publishes data/published/categories.json (the source of truth).
 */
const FALLBACK: Category[] = [
  ['system-os', 'System & OS', '系统与操作系统'],
  ['developer-tools', 'Developer Tools', '开发工具'],
  ['terminal-cli', 'Terminal & CLI', '终端与命令行'],
  ['networking', 'Networking', '网络'],
  ['database-storage', 'Database & Storage', '数据库与存储'],
  ['desktop-gui', 'Desktop & GUI', '桌面与图形界面'],
  ['web-backend', 'Web & Backend', 'Web 与后端'],
  ['ai-ml', 'AI & Machine Learning', '人工智能与机器学习'],
  ['security', 'Security', '安全'],
  ['embedded-iot', 'Embedded & IoT', '嵌入式与物联网'],
].map(([id, en, zh]) => ({
  id,
  name: { en, zh },
  description: { en: '', zh: '' },
  subcategories: [],
}));

export const categories: Category[] =
  allCategories.length > 0 ? allCategories : FALLBACK;

const ICONS: Record<string, LucideIcon> = {
  'system-os': Cog,
  'developer-tools': Wrench,
  'terminal-cli': Terminal,
  networking: Network,
  'database-storage': Database,
  'desktop-gui': Monitor,
  'web-backend': Globe,
  'ai-ml': Bot,
  security: Shield,
  'embedded-iot': Cpu,
};

export function categoryIcon(id: string): LucideIcon {
  return ICONS[id] ?? LayoutGrid;
}

export function categoryName(id: string, lang: Lang): string {
  const cat = categories.find((c) => c.id === id);
  return cat ? cat.name[lang] || cat.name.en : id;
}

export function subcategoryName(id: string, lang: Lang): string {
  for (const cat of categories) {
    const sub = cat.subcategories.find((s) => s.id === id);
    if (sub) return sub.name[lang] || sub.name.en;
  }
  return id;
}
