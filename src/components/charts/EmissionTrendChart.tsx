import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { MonthlySummary } from '@/types';
import { CHART_COLORS } from '@/utils/constants';
import { getMonthLabel, formatNumber } from '@/utils/format';

interface EmissionTrendChartProps {
  data: MonthlySummary[];
  height?: number;
}

export default function EmissionTrendChart({ data, height = 320 }: EmissionTrendChartProps) {
  const chartData = data.map((item) => ({
    ...item,
    monthLabel: getMonthLabel(item.month),
    electricityEmission: item.electricity * 0.000581,
    gasEmission: item.gas * 0.0021622,
    steamEmission: item.steam * 0.11,
  }));

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
        >
          <defs>
            <linearGradient id="emissionGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={CHART_COLORS.emission} stopOpacity={0.3} />
              <stop offset="95%" stopColor={CHART_COLORS.emission} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="monthLabel"
            tick={{ fill: '#64748b', fontSize: 12 }}
            axisLine={{ stroke: '#e2e8f0' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 12 }}
            axisLine={{ stroke: '#e2e8f0' }}
            tickLine={false}
            tickFormatter={(value) => `${value.toFixed(0)}`}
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
            formatter={(value: number, name: string) => {
              const labels: Record<string, string> = {
                totalEmission: '总排放',
                electricityEmission: '电力排放',
                gasEmission: '燃气排放',
                steamEmission: '蒸汽排放',
              };
              return [formatNumber(value, 2) + ' tCO₂', labels[name] || name];
            }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="circle"
            formatter={(value) => {
              const labels: Record<string, string> = {
                totalEmission: '总排放',
                electricityEmission: '电力排放',
                gasEmission: '燃气排放',
                steamEmission: '蒸汽排放',
              };
              return <span className="text-sm text-slate-600">{labels[value] || value}</span>;
            }}
          />
          <Line
            type="monotone"
            dataKey="totalEmission"
            name="总排放"
            stroke={CHART_COLORS.emission}
            strokeWidth={3}
            dot={{ fill: CHART_COLORS.emission, strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: 'white', strokeWidth: 2 }}
            fill="url(#emissionGradient)"
          />
          <Line
            type="monotone"
            dataKey="electricityEmission"
            name="电力排放"
            stroke={CHART_COLORS.electricity}
            strokeWidth={2}
            dot={false}
            strokeDasharray="4 4"
          />
          <Line
            type="monotone"
            dataKey="gasEmission"
            name="燃气排放"
            stroke={CHART_COLORS.gas}
            strokeWidth={2}
            dot={false}
            strokeDasharray="4 4"
          />
          <Line
            type="monotone"
            dataKey="steamEmission"
            name="蒸汽排放"
            stroke={CHART_COLORS.steam}
            strokeWidth={2}
            dot={false}
            strokeDasharray="4 4"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
