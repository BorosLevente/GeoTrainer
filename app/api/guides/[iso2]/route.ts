import { NextResponse } from "next/server";
import { loadGuide } from "@/lib/guides";

/** Egy ország útmutatója (statikus tartalom, CDN-en gyorsítótárazható). */
export async function GET(_req: Request, { params }: { params: Promise<{ iso2: string }> }) {
  const { iso2 } = await params;
  const g = await loadGuide(iso2);
  if (!g) return NextResponse.json({ error: "Nincs útmutató ehhez az országhoz." }, { status: 404 });
  return NextResponse.json(g, { headers: { "cache-control": "public, max-age=300, s-maxage=3600" } });
}
