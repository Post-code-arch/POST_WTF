"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Impression ligne par ligne : chaque enfant marqué `data-ligne` sort quand
 * il arrive à l'écran, une ligne après l'autre (une ligne, un temps mort).
 * Sans JavaScript, ou si les animations sont limitées : tout est affiché.
 */
export default function Rouleau({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.anim = "";
    const io = new IntersectionObserver(
      (entrees) => {
        entrees
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            const ligne = e.target as HTMLElement;
            ligne.style.animationDelay = `${i * 140}ms`;
            ligne.dataset.sortie = "";
            io.unobserve(ligne);
          });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    el.querySelectorAll("[data-ligne]").forEach((l) => io.observe(l));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
