"use client";
import { useEffect, useRef, useState } from "react";
import type { StreetViewLocation } from "@/types/domain";

/* Minimális típusok a Google Maps JS API-hoz (a teljes @types/google.maps csomag nélkül). */
interface GMaps { maps: { StreetViewPanorama: new (el: HTMLElement, opts: Record<string, unknown>) => unknown } }
declare global { interface Window { google?: GMaps; __gtMapsLoading?: Promise<void> } }

function loadMaps(key: string): Promise<void> {
  if (window.google?.maps) return Promise.resolve();
  if (window.__gtMapsLoading) return window.__gtMapsLoading;
  window.__gtMapsLoading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&language=hu`;
    s.async = true; s.onload = () => resolve(); s.onerror = () => reject(new Error("maps"));
    document.head.appendChild(s);
  });
  return window.__gtMapsLoading;
}

/**
 * Street View panoráma a Maps JavaScript API-val. Az utcanév-feliratok és a cím ki vannak kapcsolva (nem adják ki a választ).
 * A panorámát nem mentjük és nem gyorsítótárazzuk (Google Maps Platform feltételei).
 */
export function StreetViewPane({ location, apiKey }: { location: StreetViewLocation; apiKey: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  useEffect(() => {
    let cancelled = false;
    loadMaps(apiKey).then(() => {
      if (cancelled || !ref.current || !window.google) return;
      new window.google.maps.StreetViewPanorama(ref.current, {
        ...(location.pano_id ? { pano: location.pano_id } : { position: { lat: location.lat, lng: location.lng } }),
        pov: { heading: location.heading ?? 0, pitch: location.pitch ?? 0 }, zoom: 0,
        addressControl: false, showRoadLabels: false, linksControl: true, panControl: true, fullscreenControl: true, motionTracking: false
      });
      setState("ok");
    }).catch(() => !cancelled && setState("error"));
    return () => { cancelled = true; };
  }, [apiKey, location]);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-line bg-panel2">
      <div ref={ref} className="absolute inset-0" aria-label="Street View panoráma" role="img" />
      {state === "loading" && <p className="absolute inset-0 grid place-items-center text-sm text-mute">Street View betöltése…</p>}
      {state === "error" && <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-bad">A Street View nem tölthető be (ellenőrizd a böngészőkulcs HTTP-referrer korlátozását és a Maps JavaScript API engedélyezését).</p>}
    </div>
  );
}
