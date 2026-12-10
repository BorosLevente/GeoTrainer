"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Görgetésre reagáló, tapadó felső sáv: lap tetején átlátszó, görgetés után üveghatású neon alsó vonallal,
 * alján vékony csík jelzi, mennyit görgettél az oldalon.
 */
export function ScrollHeader({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [scrolled, setScrolled] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      setScrolled(y > 8);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);
  return (
    <header data-scrolled={scrolled} className={`scroll-header ${className}`}>
      {children}
      <div ref={bar} className="scroll-progress" aria-hidden />
    </header>
  );
}
