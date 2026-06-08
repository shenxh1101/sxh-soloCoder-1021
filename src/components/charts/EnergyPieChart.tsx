import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { EnergyBreakdown } from '@/types';
import { formatNumber, formatPercent } from '@/utils/format';

interface EnergyPieChartProps {
  data: EnergyBreakdown[];
  height?: number;
}

export default function EnergyPieChart({ data, height = 280 }: EnergyPieChartProps) {
  const total = data.reduce((sum, item) => sum + item.emission, 0);

  const chartData = data.map((item) => ({
    ...item,
    percentage: total > 0 ? (item.emission / total) * 100 : 0,
  }));

  const renderCustomizedLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
  }: {
    cx: number;
    cy: number;
    midAngle: number;
    innerRadius: number;
    outerRadius: number;
    percent: number;
  }) => {
    if (percent < 0.05) return null;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        className="text-xs font-medium"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="emission"
            label={renderCustomizedLabel}
            labelLine={false}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            }}
            formatter={(value: number, name: string, props: any) => {
              const item = props.payload;
              return [
                <div key={name} className="text-sm">
                  <div className="font-medium text-slate-700">{item.name}</div>
                  <div className="text-slate-500">
                    {formatNumber(item.value)} {item.name === '电力' ? 'kWh' : item.name === '燃气' ? 'm³' : 't'}
                  </div>
                  <div className="text-primary-600 font-medium">
                    {formatNumber(value, 2)} tCO₂ ({formatPercent(item.percentage / 100)})
                  </div>
                </div>,
                '',
              ];
            }}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            iconType="circle"
            formatter={(value, entry: any) => {
              const item = chartData.find((d) => d.name === value);
              return (
                <span className="text-sm text-slate-600">
                  {value} ({formatPercent(item?.percentage || 0)})
                </span>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
