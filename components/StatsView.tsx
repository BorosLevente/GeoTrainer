"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { GroupStat } from "@/lib/practice/stats";

const tip = { contentStyle: { background: "#171c25", border: "1px solid #2a3242", borderRadius: 12 } };
export function ProgressChart({ data }: { data: { day: string; accuracy: number }[] }) {
  return (<div className="h-64"><ResponsiveContainer><LineChart data={data}><CartesianGrid stroke="#2a3242" /><XAxis dataKey="day" stroke="#8b95a8" fontSize={11} /><YAxis domain={[0, 100]} stroke="#8b95a8" fontSize={11} unit="%" /><Tooltip {...tip} /><Line dataKey="accuracy" name="Pontosság" stroke="#22d3ee" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>);
}
export function GroupChart({ data }: { data: (GroupStat & { name: string })[] }) {
  const rows = data.map((d) => ({ name: d.name, accuracy: Math.round(d.accuracy * 100), total: d.total }));
  return (<div className="h-64"><ResponsiveContainer><BarChart data={rows}><CartesianGrid stroke="#2a3242" /><XAxis dataKey="name" stroke="#8b95a8" fontSize={11} interval={0} angle={-25} textAnchor="end" height={60} /><YAxis domain={[0, 100]} stroke="#8b95a8" fontSize={11} unit="%" /><Tooltip {...tip} /><Bar dataKey="accuracy" name="Pontosság" fill="#38bdf8" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>);
}
