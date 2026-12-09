"use client";
import { useState } from "react";
import { TrendChart, type Point } from "./Charts";

export function TrendPanel({ day, week, month }: { day: Point[]; week: Point[]; month: Point[] }) {
  const [by, setBy] = useState<"day" | "week" | "month">(day.length > 45 ? "week" : "day");
  const data = by === "day" ? day : by === "week" ? week : month;
  return (
    <div>
      <div className="mb-3 flex gap-2" role="radiogroup" aria-label="Időbeli felbontás">
        {(["day", "week", "month"] as const).map((k) => <button key={k} role="radio" aria-checked={by === k} className={`chip ${by === k ? "chip-on" : ""}`} onClick={() => setBy(k)}>{{ day: "Napi", week: "Heti", month: "Havi" }[k]}</button>)}
      </div>
      <TrendChart data={data} label="Pontosság időbeli alakulása" />
    </div>
  );
}
