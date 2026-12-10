"use client";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { Maximize2, Minus, Plus } from "lucide-react";
import { countryNameHu, numericToIso2 } from "@/lib/geo/countries";

/**
 * Világtérkép (Natural Earth 1:50m, world-atlas – nyilvános domain adat). Nagyítható/mozgatható, billentyűzetről is kezelhető
 * gombokkal; a kattintható országok listás alternatívája a hívó komponensben van (akadálymentesség).
 */
export interface WorldMapProps {
  /** ISO2 → kitöltőszín (pl. tudásszint szerint). */
  fills?: Record<string, string>;
  /** Csak ezek az országok kattinthatók (ha nincs megadva, mind). */
  selectable?: Set<string>;
  onSelect?: (iso2: string) => void;
  selected?: string | null;
  correct?: string | null;
  wrong?: string | null;
  disabled?: boolean;
  label: string;
  initialView?: "world" | "europe";
  titles?: Record<string, string>;
}

const W = 960, H = 500;
type Shape = { iso2: string; d: string; name: string };
let cache: Shape[] | null = null;

async function loadShapes(): Promise<Shape[]> {
  if (cache) return cache;
  const topo = (await import("world-atlas/countries-50m.json")).default as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>;
  const projection = geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], { type: "Sphere" });
  const path = geoPath(projection);
  cache = fc.features.map((f: Feature<Geometry, { name: string }>) => {
    const iso2 = numericToIso2(f.id as string | undefined, f.properties?.name) ?? "";
    return { iso2, d: path(f) ?? "", name: (iso2 && countryNameHu(iso2)) || f.properties?.name || "" };
  }).filter((s) => s.d && s.iso2 !== "AQ");
  return cache;
}

const EUROPE = { k: 4.2, x: -1678, y: -125 };

export function WorldMap({ fills = {}, selectable, onSelect, selected, correct, wrong, disabled, label, initialView = "world", titles = {} }: WorldMapProps) {
  const [shapes, setShapes] = useState<Shape[] | null>(cache);
  const [err, setErr] = useState(false);
  const [t, setT] = useState(initialView === "europe" ? EUROPE : { k: 1, x: 0, y: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => { if (!shapes) loadShapes().then(setShapes).catch(() => setErr(true)); }, [shapes]);

  const zoom = (factor: number, cx = W / 2, cy = H / 2) => setT((p) => {
    const k = Math.max(1, Math.min(24, p.k * factor));
    const f = k / p.k;
    return { k, x: cx - (cx - p.x) * f, y: cy - (cy - p.y) * f };
  });
  const toSvg = (clientX: number, clientY: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return { x: W / 2, y: H / 2 };
    return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H };
  };
  const onWheel = (e: RWheelEvent) => { const p = toSvg(e.clientX, e.clientY); zoom(e.deltaY < 0 ? 1.25 : 0.8, p.x, p.y); };
  const onDown = (e: RPointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, tx: t.x, ty: t.y, moved: false }; };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current; if (!d) return;
    const r = svgRef.current?.getBoundingClientRect(); if (!r) return;
    const dx = ((e.clientX - d.x) / r.width) * W, dy = ((e.clientY - d.y) / r.height) * H;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    if (d.moved) setT((p) => ({ ...p, x: d.tx + dx, y: d.ty + dy }));
  };
  const onUp = () => { setTimeout(() => { drag.current = null; }, 0); };

  const sorted = useMemo(() => {
    if (!shapes) return [];
    const top = new Set([selected, correct, wrong, hover].filter(Boolean) as string[]);
    return [...shapes.filter((s) => !top.has(s.iso2)), ...shapes.filter((s) => top.has(s.iso2))];
  }, [shapes, selected, correct, wrong, hover]);

  if (err) return <p className="text-sm text-bad">A térkép nem tölthető be. Használd a listás választást.</p>;
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-[#dcefff]">
      {!shapes && <div className="grid aspect-[96/50] place-items-center text-sm text-mute" role="status">Térkép betöltése…</div>}
      {shapes && (
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block w-full touch-none select-none"
          onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}>
          <g transform={`translate(${t.x},${t.y}) scale(${t.k})`}>
            {sorted.map((s) => {
              const can = !disabled && !!onSelect && (!selectable || selectable.has(s.iso2));
              const fill = s.iso2 === correct ? "#16a34a" : s.iso2 === wrong ? "#e11d48" : s.iso2 === selected ? "#0ea5e9" : fills[s.iso2] ?? (selectable && !selectable.has(s.iso2) ? "#ffffff" : "#b9c9da");
              return (
                <path key={s.iso2 + s.d.length} d={s.d} fill={fill} stroke={s.iso2 === hover && can ? "#1c2b3a" : "#dcefff"} strokeWidth={s.iso2 === hover && can ? 1.2 : 0.5}
                  vectorEffect="non-scaling-stroke" className={can ? "cursor-pointer" : ""}
                  onPointerEnter={() => setHover(s.iso2)} onPointerLeave={() => setHover((h) => (h === s.iso2 ? null : h))}
                  onClick={() => { if (can && !drag.current?.moved) onSelect!(s.iso2); }}>
                  <title>{titles[s.iso2] ?? s.name}</title>
                </path>
              );
            })}
          </g>
        </svg>
      )}
      {hover && shapes && <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-panel/90 px-2 py-1 text-xs" aria-hidden>{titles[hover] ?? shapes.find((s) => s.iso2 === hover)?.name}</div>}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1">
        <button type="button" className="btn p-2" aria-label="Nagyítás" onClick={() => zoom(1.5)}><Plus size={16} /></button>
        <button type="button" className="btn p-2" aria-label="Kicsinyítés" onClick={() => zoom(1 / 1.5)}><Minus size={16} /></button>
        <button type="button" className="btn p-2" aria-label="Teljes nézet" onClick={() => setT({ k: 1, x: 0, y: 0 })}><Maximize2 size={16} /></button>
        <button type="button" className="btn px-2 py-1 text-[11px]" aria-label="Európa nagyítása" onClick={() => setT(EUROPE)}>EU</button>
      </div>
    </div>
  );
}
