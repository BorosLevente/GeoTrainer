"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/**
 * Egysorozatos diagramok (egy szín: brand), visszafogott rács/tengely, 2px vonal, 4px lekerekített oszlopvég, hover-tooltip.
 * Minden diagram mellett táblázatos nézet is van az oldalon (akadálymentesség).
 */
const AXIS = "#8b95a8", GRID = "#273044", SERIES = "#38bdf8";
const tip = { contentStyle: { background: "#131822", border: "1px solid #273044", borderRadius: 12, color: "#e6eaf2", fontSize: 12 }, cursor: { fill: "rgba(56,189,248,0.06)", stroke: "#38bdf8", strokeWidth: 1 } };

export interface Point { label: string; accuracy: number; total: number }

export function TrendChart({ data, label }: { data: Point[]; label: string }) {
  return (
    <div className="h-64" role="img" aria-label={label}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis domain={[0, 100]} stroke={AXIS} fontSize={11} unit="%" tickLine={false} axisLine={false} />
          <Tooltip {...tip} formatter={(v: number, _n, p) => [`${v}% (${(p.payload as Point).total} válasz)`, "Pontosság"]} />
          <Line dataKey="accuracy" name="Pontosság" stroke={SERIES} strokeWidth={2} dot={data.length < 20 ? { r: 4, strokeWidth: 2, stroke: "#131822" } : false} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AccuracyBars({ data, label, height = 256 }: { data: Point[]; label: string; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barCategoryGap="30%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} interval={0} angle={data.length > 6 ? -25 : 0} textAnchor={data.length > 6 ? "end" : "middle"} height={data.length > 6 ? 60 : 30} />
          <YAxis domain={[0, 100]} stroke={AXIS} fontSize={11} unit="%" tickLine={false} axisLine={false} />
          <Tooltip {...tip} formatter={(v: number, _n, p) => [`${v}% (${(p.payload as Point).total} válasz)`, "Pontosság"]} />
          <Bar dataKey="accuracy" name="Pontosság" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
