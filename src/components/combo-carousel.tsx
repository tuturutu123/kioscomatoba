"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ComboCard, type ComboCardData } from "@/components/combo-card";

/**
 * Carrusel de combos: scroll horizontal táctil + flechas.
 * Es un Client Component pequeño (solo el estado de los botones); las tarjetas
 * siguen siendo server-renderizadas en el HTML inicial. Sin estilos inline para
 * no romper la CSP con nonce.
 */
export function ComboCarousel({
  combos,
  eyebrow,
  title,
}: {
  combos: ComboCardData[];
  eyebrow?: string;
  title: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(combos.length > 1);

  const updateArrows = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    setCanPrev(track.scrollLeft > 2);
    setCanNext(track.scrollLeft < maxScroll - 2);
  }, []);

  useEffect(() => {
    updateArrows();
    const track = trackRef.current;
    if (!track) return;

    window.addEventListener("resize", updateArrows);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateArrows);
    observer?.observe(track);

    return () => {
      window.removeEventListener("resize", updateArrows);
      observer?.disconnect();
    };
  }, [updateArrows, combos.length]);

  const move = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const firstItem = track.querySelector<HTMLElement>("[data-carousel-item]");
    const step = firstItem
      ? firstItem.getBoundingClientRect().width + 12
      : track.clientWidth * 0.8;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-3 sm:mb-6">
        <div>
          {eyebrow && (
            <span className="promo-text text-xs font-black uppercase tracking-widest">
              {eyebrow}
            </span>
          )}
          <h2 className="text-xl font-black sm:text-3xl">{title}</h2>
          <p className="muted-text mt-0.5 text-xs sm:text-sm">
            Deslizá o usá las flechas para ver todos los combos.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            aria-label="Ver combos anteriores"
            disabled={!canPrev}
            onClick={() => move(-1)}
            className="btn-outline inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Ver más combos"
            disabled={!canNext}
            onClick={() => move(1)}
            className="btn-outline inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={updateArrows}
        role="region"
        aria-label="Combos promocionales"
        tabIndex={0}
        className="snap-row -mx-4 px-4 pb-3 sm:mx-0 sm:px-0 sm:pb-4"
      >
        {combos.map((combo) => (
          <div key={combo.id} data-carousel-item className="w-[86vw] max-w-sm sm:w-[24rem]">
            <ComboCard combo={combo} />
          </div>
        ))}
      </div>
    </div>
  );
}
