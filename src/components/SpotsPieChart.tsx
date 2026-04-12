import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { PoolData } from '@/lib/pool-store';

interface SpotsPieChartProps {
  pool: PoolData;
  size?: number;
}

const OPEN_COLOR = 'hsl(142, 71%, 45%)';
const CLOSED_COLOR = 'hsl(0, 72%, 51%)';

export default function SpotsPieChart({ pool, size = 120 }: SpotsPieChartProps) {
  const filled = pool.members.length;
  const available = pool.max_players - filled;

  // Individual slices: one per spot
  const data = [
    ...Array.from({ length: filled }, (_, i) => ({
      name: pool.members[i]?.display_name || `Player ${i + 1}`,
      value: 1,
      type: 'closed' as const,
    })),
    ...Array.from({ length: available }, (_, i) => ({
      name: `Open Spot ${i + 1}`,
      value: 1,
      type: 'open' as const,
    })),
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
              strokeWidth={1}
              stroke="hsl(var(--background))"
            >
              {data.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.type === 'open' ? OPEN_COLOR : CLOSED_COLOR}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: 'hsl(220, 18%, 11%)',
                border: '1px solid hsl(220, 14%, 22%)',
                borderRadius: '8px',
                fontSize: '11px',
                color: 'hsl(40, 20%, 92%)',
              }}
              formatter={(_: any, __: any, props: any) => {
                const entry = data[props.dataKey === 'value' ? 0 : props.dataKey];
                return [props.payload.name, props.payload.type === 'open' ? '🟢 Open' : '🔴 Taken'];
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex gap-3 mt-1">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full" style={{ background: CLOSED_COLOR }} />
          <span className="text-[10px] text-muted-foreground">Taken ({filled})</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full" style={{ background: OPEN_COLOR }} />
          <span className="text-[10px] text-muted-foreground">Open ({available})</span>
        </div>
      </div>
    </div>
  );
}
