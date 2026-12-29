import type { ReactNode, SVGProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Hourglass, Inbox } from 'lucide-react';
import type { ProjectStatus, ProjectType } from '../types';

export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
      {children}
    </main>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="type-section-title">{title}</h2>
        {subtitle && (
          <p className="type-aux mt-1">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function Badge({
  children,
  tone = 'zinc',
}: {
  children: ReactNode;
  tone?: 'zinc' | 'rust' | 'green' | 'amber' | 'red';
}) {
  const tones: Record<string, string> = {
    zinc: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    rust: 'bg-orange-50 text-rust-dark dark:bg-orange-950/60 dark:text-rust-light',
    green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    red: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-xs font-medium transition-colors duration-200 ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function TypeBadge({ type }: { type: ProjectType }) {
  const { t } = useTranslation();
  if (type === 'unknown') return null;
  return <Badge tone={type === 'new' ? 'zinc' : 'rust'}>{t(`types.${type}`)}</Badge>;
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const { t } = useTranslation();
  const tone =
    status === 'active'
      ? 'green'
      : status === 'maintenance'
        ? 'amber'
        : status === 'archived' || status === 'inactive'
          ? 'red'
          : 'zinc';
  const dot =
    status === 'active'
      ? 'bg-emerald-500'
      : status === 'maintenance'
        ? 'bg-amber-500'
        : status === 'archived' || status === 'inactive'
          ? 'bg-red-500'
          : 'bg-zinc-400';
  return (
    <Badge tone={tone}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden />
      {t(`status.${status}`)}
    </Badge>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 px-6 py-8 text-center text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
      <Inbox className="h-5 w-5" strokeWidth={1.5} aria-hidden />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function AccumulatingNotice({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex gap-3 rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-4 dark:border-amber-800/60 dark:bg-amber-950/40">
      <Hourglass className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
      <div>
        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">{title}</p>
        <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">{detail}</p>
      </div>
    </div>
  );
}

export const inputClass =
  'w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-rust focus:ring-2 focus:ring-rust/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100';

export const labelClass =
  'mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400';

/** GitHub mark (lucide-react no longer ships brand icons); feather-style stroke icon. */
export function GithubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
    </svg>
  );
}
