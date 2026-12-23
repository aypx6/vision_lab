import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HistogramData } from '../../types/vision';

interface HistogramChartProps {
  data: HistogramData;
  showRgb?: boolean;
  title?: string;
}

export function HistogramChart({
  data,
  showRgb = true,
  title = 'Intensity histogram (0–255)',
}: HistogramChartProps) {
  // Bin into 128 buckets of 2 levels for crisp, fast SVG rendering without losing shape
  const chartData = useMemo(() => {
    const out: { bin: number; r: number; g: number; b: number; y: number }[] = [];
    for (let i = 0; i < 256; i += 2) {
      out.push({
        bin: i,
        r: (data.r[i] ?? 0) + (data.r[i + 1] ?? 0),
        g: (data.g[i] ?? 0) + (data.g[i + 1] ?? 0),
        b: (data.b[i] ?? 0) + (data.b[i + 1] ?? 0),
        y: (data.y[i] ?? 0) + (data.y[i + 1] ?? 0),
      });
    }
    return out;
  }, [data]);

  return (
    <div className="rounded-xl border border-border bg-surface p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink">{title}</span>
        <div className="flex items-center gap-3 text-[10px] text-ink-muted">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-zinc-200" />Y
          </span>
          {showRgb && (
            <>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-400" />R
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />G
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400" />B
              </span>
            </>
          )}
        </div>
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid stroke="#1f2128" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="bin"
              type="number"
              domain={[0, 254]}
              ticks={[0, 64, 128, 192, 254]}
              tick={{ fill: '#71717a', fontSize: 10 }}
              axisLine={{ stroke: '#23252b' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#71717a', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#111215',
                border: '1px solid #2e313a',
                borderRadius: 8,
                fontSize: 11,
                color: '#f4f4f5',
              }}
              labelFormatter={(v) => `Intensity ${v}–${Number(v) + 1}`}
            />
            {showRgb && (
              <>
                <Area
                  type="monotone"
                  dataKey="r"
                  name="Red"
                  stroke="#f87171"
                  fill="#f87171"
                  fillOpacity={0.08}
                  strokeWidth={1.25}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="g"
                  name="Green"
                  stroke="#34d399"
                  fill="#34d399"
                  fillOpacity={0.08}
                  strokeWidth={1.25}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="b"
                  name="Blue"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.08}
                  strokeWidth={1.25}
                  isAnimationActive={false}
                />
              </>
            )}
            <Area
              type="monotone"
              dataKey="y"
              name="Luminance (Y)"
              stroke="#e4e4e7"
              fill="#e4e4e7"
              fillOpacity={0.14}
              strokeWidth={1.5}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
