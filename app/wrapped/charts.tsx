"use client";

// Wrapped's two charts (Recharts). Both are one series in one hue, so there's no legend: the
// section title says what's plotted. Every value is also visible without hovering: energy on the
// axis labels, time spent as a number at the end of each bar.
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

const SERIES = "#9887ef"; // validated against the card surface (#1f1d2e) for contrast and lightness
const SURFACE = "#1f1d2e";
const INK = "#ece8f4";
const MUTED = "#9c97ad";
const GRID = "#2c2a3d";
const ENERGY_NAMES = ["", "low", "medium", "high"];

type TipProps = TooltipContentProps<ValueType, NameType>;

function Tip({ value, caption }: { value: string; caption: string }) {
  return (
    <div className="chart-tip">
      <strong>{value}</strong>
      <span>{caption}</span>
    </div>
  );
}

// Energy through the week: low / medium / high, with gaps where there's no answer.
export function EnergyChart({ points }: { points: { day: string; energy: number | null }[] }) {
  const said = points.filter((p) => p.energy !== null).map((p) => `${p.day} ${ENERGY_NAMES[p.energy!]}`);
  return (
    <figure className="chart" aria-label={`Energy: ${said.join(", ")}`}>
      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" tickLine={false} axisLine={{ stroke: GRID }} tick={{ fill: MUTED, fontSize: 12 }} interval={0} />
          <YAxis
            domain={[1, 3]}
            ticks={[1, 2, 3]}
            tickFormatter={(v: number) => ENERGY_NAMES[v]}
            width={58}
            tickLine={false}
            axisLine={false}
            tick={{ fill: MUTED, fontSize: 12 }}
          />
          <Tooltip
            cursor={{ stroke: MUTED, strokeWidth: 1 }}
            content={({ active, payload, label }: TipProps) =>
              active && payload?.[0]?.value ? <Tip value={ENERGY_NAMES[Number(payload[0].value)]} caption={String(label)} /> : null
            }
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
            activeDot={{ r: 6, fill: SERIES, stroke: SURFACE, strokeWidth: 2 }}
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
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 28, bottom: 4, left: 0 }} barCategoryGap={2}>
          <XAxis type="number" domain={[0, max]} hide />
          <YAxis
            type="category"
            dataKey="label"
            width={112}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tick={{ fill: INK, fontSize: 14 }}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.06)" }}
            content={({ active, payload, label }: TipProps) =>
              active && payload?.[0] ? (
                <Tip value={`${payload[0].value} ${payload[0].value === 1 ? "day" : "days"}`} caption={String(label)} />
              ) : null
            }
          />
          <Bar dataKey="count" fill={SERIES} barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="count" position="right" fill={INK} fontSize={13} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
