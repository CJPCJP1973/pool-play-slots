import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { PoolData } from '@/lib/pool-store';

interface SpotsPieChartProps {
  pool: PoolData;
  size?: number;
}

const FILLED_COLOR = 'hsl(43, 96%, 56%)';
const AVAILABLE_COLOR = 'hsl(220, 14%, 18%)';

export default function SpotsPieChart({ pool, size = 120 }: SpotsPieChartProps) {
  const filled = pool.members.length;
  const available = pool.max_players - filled;

  const data = [
    { name: 'Filled', value: filled },
    { name: 'Available', value: available },
  ];

  return (
    <div className="flex flex-col items-center">
      <div style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={size * 0.3}
              outerRadius={size * 0.45}
              dataKey="value"
              strokeWidth={0}
            >
              <Cell fill={FILLED_COLOR} />
              <Cell fill={AVAILABLE_COLOR} />
            </Pie>
            <Tooltip
              contentStyle={{
                background: 'hsl(220, 18%, 11%)',
                border: '1px solid hsl(220, 14%, 22%)',
                borderRadius: '8px',
                fontSize: '11px',
                color: 'hsl(40, 20%, 92%)',
              }}
              formatter={(value: number, name: string) => [`${value} spot${value !== 1 ? 's' : ''}`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex gap-3 mt-1">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-primary" />
          <span className="text-[10px] text-muted-foreground">Filled ({filled})</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-border" />
          <span className="text-[10px] text-muted-foreground">Open ({available})</span>
        </div>
      </div>
    </div>
  );
}
