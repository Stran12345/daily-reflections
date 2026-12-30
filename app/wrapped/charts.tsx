"use client";

// Wrapped's two charts (Recharts). Both are one series in one hue, so there's no legend: the
// section title says what's plotted. They're static on purpose (decided 2026-12-29): no tooltips
// or tap highlights, since every value is already printed: energy on the axis labels, time spent
// as a number at the end of each bar.
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

const SERIES = "#9887ef"; // validated against the card surface (#1f1d2e) for contrast and lightness
const SURFACE = "#1f1d2e";
const INK = "#ece8f4";
const MUTED = "#9c97ad";
const GRID = "#2c2a3d";
const ENERGY_NAMES = ["", "low", "medium", "high"];

// Energy through the week: low / medium / high, with gaps where there's no answer.
// `tickInterval` skips x labels: 0 shows every day (a week), 6 shows every 7th (a month).
export function EnergyChart({
  points,
  tickInterval = 0,
}: {
  points: { day: string; energy: number | null }[];
  tickInterval?: number;
}) {
  const said = points.filter((p) => p.energy !== null).map((p) => `${p.day} ${ENERGY_NAMES[p.energy!]}`);
  return (
    <figure className="chart" aria-label={`Energy: ${said.join(", ")}`}>
      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" tickLine={false} axisLine={{ stroke: GRID }} tick={{ fill: MUTED, fontSize: 12 }} interval={tickInterval} />
          <YAxis
            domain={[1, 3]}
            ticks={[1, 2, 3]}
            tickFormatter={(v: number) => ENERGY_NAMES[v]}
            width={58}
            tickLine={false}
            axisLine={false}
            tick={{ fill: MUTED, fontSize: 12 }}
          />
          <Line
            type="monotone"
            dataKey="energy"
            stroke={SERIES}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            connectNulls={false}
            dot={{ r: 4, fill: SERIES, stroke: SURFACE, strokeWidth: 2 }}
            activeDot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}

// How I spent my days: one bar per answer, most days first, the count at the end of the bar.
export function TimeSpentChart({ rows }: { rows: { label: string; count: number }[] }) {
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <figure className="chart" aria-label={rows.map((r) => `${r.label}: ${r.count} ${r.count === 1 ? "day" : "days"}`).join(", ")}>
      <ResponsiveContainer width="100%" height={rows.length * 34 + 8}>
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 28, bottom: 4, left: 0 }}
          barCategoryGap={2}
          accessibilityLayer={false}
        >
          <XAxis type="number" domain={[0, max]} hide />
          <YAxis
            type="category"
            dataKey="label"
            width={112}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tick={{ fill: INK, fontSize: 14 }}
          />
          <Bar dataKey="count" fill={SERIES} barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="count" position="right" fill={INK} fontSize={13} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
