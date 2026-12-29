import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '../lib/format';

export interface StarPoint {
  date: string;
  stars: number;
  forks: number;
}

/** Lazily loaded (React.lazy in ProjectDetail) so Recharts stays out of the main bundle. */
export default function StarChart({ data }: { data: StarPoint[] }) {
  const { t } = useTranslation();
  return (
    <div className="h-72 w-full text-zinc-500 dark:text-zinc-400">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.15} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={40} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tickFormatter={(v: number) => formatNumber(v)}
            domain={['auto', 'auto']}
          />
          <Tooltip
            formatter={(value, name) => [
              formatNumber(Number(value)),
              name === 'stars' ? t('project.stars') : t('project.forks'),
            ]}
            contentStyle={{
              backgroundColor: 'var(--color-zinc-900, #18181b)',
              border: '1px solid rgba(127,127,127,0.3)',
              borderRadius: 8,
              color: '#fafafa',
            }}
          />
          <Area
            type="monotone"
            dataKey="stars"
            stroke="#f74c00"
            strokeWidth={2}
            fill="#f74c00"
            fillOpacity={0.15}
          />
          <Area
            type="monotone"
            dataKey="forks"
            stroke="#a1a1aa"
            strokeWidth={1.5}
            fill="#a1a1aa"
            fillOpacity={0.08}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
