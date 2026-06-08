import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { ReductionProject } from '@/types';
import { formatNumber } from '@/utils/format';

interface ReductionComparisonChartProps {
  projects: ReductionProject[];
  height?: number;
}

export default function ReductionComparisonChart({
  projects,
  height = 300,
}: ReductionComparisonChartProps) {
  const chartData = projects
    .filter((p) => p.status !== 'planning')
    .slice(0, 6)
    .map((project) => ({
      name: project.name.length > 8 ? project.name.slice(0, 8) + '...' : project.name,
      fullName: project.name,
      预期减排: project.expectedReduction,
      实际减排: project.actualReduction,
    }));

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#64748b', fontSize: 11 }}
            axisLine={{ stroke: '#e2e8f0' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 12 }}
            axisLine={{ stroke: '#e2e8f0' }}
            tickLine={false}
            label={{
              value: 'tCO₂',
              angle: -90,
              position: 'insideLeft',
              style: { fill: '#64748b', fontSize: 12 },
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            }}
            formatter={(value: number, name: string) => [
              formatNumber(value, 1) + ' tCO₂',
              name,
            ]}
            labelFormatter={(label, payload: any) => {
              return payload?.[0]?.payload?.fullName || label;
            }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="circle"
            formatter={(value) => (
              <span className="text-sm text-slate-600">{value}</span>
            )}
          />
          <Bar
            dataKey="预期减排"
            fill="#94a3b8"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="实际减排"
            fill="#22c55e"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
