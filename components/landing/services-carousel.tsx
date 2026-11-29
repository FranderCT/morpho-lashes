"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ServiceCard, type ServiceCardData } from "@/components/landing/service-card";
import { Button } from "@/components/ui/button";

const AUTOPLAY_MS = 3500;

/**
 * Carrusel de servicios: avanza solo una tarjeta a la vez y también se desliza con el dedo, el trackpad,
 * el teclado o las flechas. Se detiene mientras se usa y si el sistema pide reducir el movimiento.
 */
export function ServicesCarousel({ services }: { services: ServiceCardData[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  const updateEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const start = track.scrollLeft <= 1;
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    // También se dispara al empezar a observar, así que fija el estado inicial.
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track);
    return () => observer.disconnect();
  }, [updateEdges]);

  useEffect(() => {
    if (paused) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      const track = trackRef.current;
      const card = track?.firstElementChild;
      if (!track || !card || reducedMotion.matches) return;
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 1) {
        track.scrollTo({ left: 0 });
        return;
      }
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.scrollBy({ left: card.getBoundingClientRect().width + gap });
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [paused]);

  function move(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (track.clientWidth + gap) });
  }

  return (
    <div
      aria-roledescription="carrusel"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Solo el foco de teclado detiene el avance; un clic en las flechas no lo deja detenido.
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-4xl tracking-tight sm:text-5xl">Servicios</h2>
        {services.length > 0 && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="size-12 rounded-full border-primary"
              aria-label="Servicios anteriores"
              disabled={edges.start}
              onClick={() => move(-1)}
            >
              <ChevronLeft className="size-5" />
            </Button>
            <Button
              variant="outline"
              className="size-12 rounded-full border-primary"
              aria-label="Servicios siguientes"
              disabled={edges.end}
              onClick={() => move(1)}
            >
              <ChevronRight className="size-5" />
            </Button>
          </div>
        )}
      </div>

      {services.length === 0 ? (
        <p className="mt-8 text-lg">Aún no hay servicios publicados.</p>
      ) : (
        <ul
          ref={trackRef}
          onScroll={updateEdges}
          tabIndex={0}
          aria-label="Lista de servicios"
          className="mt-8 flex snap-x snap-mandatory gap-8 overflow-x-auto pb-2 [scrollbar-width:none] motion-safe:scroll-smooth"
        >
          {services.map((service, index) => (
            <li
              key={service.idService}
              className="flex shrink-0 basis-full snap-start flex-col sm:basis-[calc((100%-2rem)/2)] lg:basis-[calc((100%-4rem)/3)]"
            >
              <ServiceCard service={service} eager={index < 3} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
