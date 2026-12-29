import type { HistorySnapshot, Project } from '../types';

export interface Growth {
  project: Project;
  /** Absolute star growth over the period. */
  growth: number;
  /** Growth rate in percent; null when the baseline is 0 (no division by zero). */
  rate: number | null;
  baselineStars: number;
  baselineDate: string;
  latestDate: string;
}

export type PeriodDays = 1 | 7 | 30;

function snapshotMap(snapshot: HistorySnapshot): Map<string, number> {
  const map = new Map<string, number>();
  for (const entry of snapshot.projects) {
    map.set(entry.id, entry.stars);
    map.set(entry.full_name, entry.stars);
  }
  return map;
}

/**
 * Pick the baseline snapshot for a period: the latest snapshot taken on or
 * before (latestDate - days). Returns null when history does not reach that
 * far back yet — callers must show "data accumulating" instead of inventing
 * numbers.
 */
export function baselineSnapshot(
  history: HistorySnapshot[],
  days: PeriodDays,
): { latest: HistorySnapshot; baseline: HistorySnapshot } | null {
  if (history.length < 2) return null;
  const latest = history[history.length - 1];
  const target = new Date(`${latest.date}T00:00:00Z`).getTime() - days * 86400000;
  let baseline: HistorySnapshot | null = null;
  for (const snapshot of history) {
    const t = new Date(`${snapshot.date}T00:00:00Z`).getTime();
    if (t <= target) baseline = snapshot;
    else break;
  }
  if (!baseline || baseline.date === latest.date) return null;
  return { latest, baseline };
}

export function hasEnoughHistory(
  history: HistorySnapshot[],
  days: PeriodDays,
): boolean {
  return baselineSnapshot(history, days) !== null;
}

/** Star growth per project over the period, or null if history is insufficient. */
export function computeGrowth(
  projects: Project[],
  history: HistorySnapshot[],
  days: PeriodDays,
): Growth[] | null {
  const pair = baselineSnapshot(history, days);
  if (!pair) return null;
  const baselineStars = snapshotMap(pair.baseline);
  const latestStars = snapshotMap(pair.latest);
  const results: Growth[] = [];
  for (const project of projects) {
    const before = baselineStars.get(project.id) ?? baselineStars.get(project.full_name);
    const after = latestStars.get(project.id) ?? latestStars.get(project.full_name);
    if (before === undefined || after === undefined) continue;
    const growth = after - before;
    results.push({
      project,
      growth,
      rate: before > 0 ? (growth / before) * 100 : null,
      baselineStars: before,
      baselineDate: pair.baseline.date,
      latestDate: pair.latest.date,
    });
  }
  return results;
}

export function growthByProjectId(
  projects: Project[],
  history: HistorySnapshot[],
  days: PeriodDays,
): Map<string, Growth> | null {
  const growth = computeGrowth(projects, history, days);
  if (!growth) return null;
  return new Map(growth.map((g) => [g.project.id, g]));
}

/** Star history series for one project, for the detail-page chart. */
export function starSeries(
  project: Project,
  history: HistorySnapshot[],
): { date: string; stars: number; forks: number }[] {
  const series: { date: string; stars: number; forks: number }[] = [];
  for (const snapshot of history) {
    const entry = snapshot.projects.find(
      (e) => e.id === project.id || e.full_name === project.full_name,
    );
    if (entry) {
      series.push({ date: snapshot.date, stars: entry.stars, forks: entry.forks });
    }
  }
  return series;
}
