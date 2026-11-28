"use client";

import { useEffect, useRef } from "react";

/*
 * Fondo animado del hero: unas pocas mariposas morpho en línea fina que vuelan alrededor del texto.
 * Coordenadas de las alas en unidades (1 = envergadura de un lado); el cuerpo va en el eje Y, cabeza hacia -Y.
 */
const FOREWING = "M.04-.12C.25-.62.72-.8 1-.68C1.02-.4.86-.08.58.02C.38.08.16.05.04.02Z";
const HINDWING = "M.04.02C.34 0 .72.13.69.4C.66.66.43.77.27.62C.14.49.07.28.04.14Z";
/** Nervaduras curvas, con la misma curva de una pestaña. */
const VEINS = "M.08-.1C.28-.36.52-.5.8-.56M.09-.05C.34-.2.55-.23.76-.22M.09.1C.26.16.42.27.5.44";

type Butterfly = {
  x: number;
  y: number;
  /** Rumbo en radianes. */
  heading: number;
  /** Media envergadura en px; las pequeñas se ven más lejos: más lentas y tenues. */
  size: number;
  depth: number;
  flap: number;
  seed: number;
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** Diferencia más corta entre dos ángulos. */
const angleDelta = (to: number, from: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function createFlock(width: number, height: number): Butterfly[] {
  const count = width < 640 ? 4 : width < 1100 ? 5 : 7;
  return Array.from({ length: count }, (_, i) => {
    // Repartidas a los lados para no arrancar encima del título.
    const left = i % 2 === 0;
    const depth = i / (count - 1);
    const base = width < 640 ? 13 : 18;
    return {
      x: width * (left ? 0.04 + Math.random() * 0.2 : 0.76 + Math.random() * 0.2),
      y: height * (0.12 + ((i + Math.random() * 0.6) / count) * 0.76),
      heading: -Math.PI / 2 + (Math.random() - 0.5) * 1.6,
      size: base + depth * base * 1.1,
      depth,
      flap: Math.random() * Math.PI * 2,
      seed: Math.random() * 100,
    };
  });
}

export function HeroButterflies() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const wings = [new Path2D(FOREWING), new Path2D(HINDWING)];
    const veins = new Path2D(VEINS);
    const styles = getComputedStyle(canvas);
    const main = styles.getPropertyValue("--brand-main").trim();
    const sub = styles.getPropertyValue("--brand-sub").trim();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let flock: Butterfly[] = [];
    let time = 0;
    let last = 0;
    let frame = 0;
    let visible = true;

    /** Distancia a la elipse del texto: < 1 es encima del título y los botones. */
    const textDistance = (b: Butterfly) =>
      Math.hypot((b.x - width / 2) / Math.min(width * 0.42, 500), (b.y - height / 2) / Math.min(height * 0.42, 280));

    function update(b: Butterfly, dt: number) {
      // Deambular: suma de dos ondas lentas, distinta para cada mariposa.
      let turn = Math.sin(time * 0.7 + b.seed) * 0.7 + Math.sin(time * 1.9 + b.seed * 3) * 0.5;

      const fromCenter = Math.atan2(b.y - height / 2, b.x - width / 2);
      const near = textDistance(b);
      if (near < 1.1) turn += angleDelta(fromCenter, b.heading) * (1.1 - near) * 1.8;

      const margin = b.size * 1.5;
      if (b.x < margin || b.x > width - margin || b.y < margin || b.y > height - margin) {
        turn += angleDelta(fromCenter + Math.PI, b.heading) * 1.6;
      }

      b.heading += turn * dt;
      // Alterna ráfagas de aleteo con planeos suaves.
      const effort = clamp(0.65 + Math.sin(time * 0.5 + b.seed * 2));
      b.flap += dt * (3 + effort * 8);
      const speed = (18 + b.depth * 26) * (0.7 + effort * 0.5);
      b.x += Math.cos(b.heading) * speed * dt;
      // El vaivén vertical sigue al aleteo.
      b.y += (Math.sin(b.heading) * speed - Math.sin(b.flap) * 9 * effort) * dt;
      b.x = clamp(b.x, -b.size, width + b.size);
      b.y = clamp(b.y, -b.size, height + b.size);
    }

    function draw(ctx: CanvasRenderingContext2D, b: Butterfly) {
      // Se desvanecen al pasar por encima del texto para no estorbar la lectura.
      const alpha = (0.35 + b.depth * 0.45) * (0.2 + 0.8 * clamp((textDistance(b) - 0.6) / 0.5));
      // Aleteo visto desde arriba: las alas se estrechan al subir.
      const open = 0.18 + 0.82 * Math.abs(Math.cos(b.flap / 2));
      const s = b.size;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.heading + Math.PI / 2);
      ctx.strokeStyle = main;
      ctx.fillStyle = sub;
      ctx.lineCap = "round";

      for (const side of [-1, 1]) {
        // Se transforma el trazo y no el contexto para que el grosor de línea no se deforme.
        const matrix = new DOMMatrix().scale(side * open * s, s);
        for (const wing of wings) {
          const path = new Path2D();
          path.addPath(wing, matrix);
          ctx.globalAlpha = alpha * 0.22;
          ctx.fill(path);
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.1;
          ctx.stroke(path);
        }
        const detail = new Path2D();
        detail.addPath(veins, matrix);
        ctx.globalAlpha = alpha * 0.55;
        ctx.lineWidth = 0.8;
        ctx.stroke(detail);
      }

      // Cuerpo y antenas.
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.6, s * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.2);
      ctx.lineTo(0, s * 0.32);
      ctx.stroke();
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(0, -s * 0.2);
        ctx.quadraticCurveTo(side * s * 0.05, -s * 0.5, side * s * 0.24, -s * 0.62);
      }
      ctx.stroke();
      ctx.restore();
    }

    function render() {
      ctx!.clearRect(0, 0, width, height);
      for (const b of flock) draw(ctx!, b);
    }

    function tick(now: number) {
      // Se limita el salto para que no «teletransporten» al volver a la pestaña.
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;
      for (const b of flock) update(b, dt);
      render();
      frame = requestAnimationFrame(tick);
    }

    /** Anima solo si el hero está en pantalla y el usuario no pidió menos movimiento. */
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !reducedMotion.matches) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else {
        render();
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(clientWidth * ratio);
      canvas.height = Math.round(clientHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Cruzar entre móvil y escritorio cambia cantidad y tamaño; si no, solo se reubican.
      if (!flock.length || width < 640 !== clientWidth < 640) {
        flock = createFlock(clientWidth, clientHeight);
      } else {
        for (const b of flock) {
          b.x *= clientWidth / width;
          b.y *= clientHeight / height;
        }
      }
      width = clientWidth;
      height = clientHeight;
      render();
    });

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });

    resizeObserver.observe(canvas);
    intersectionObserver.observe(canvas);
    reducedMotion.addEventListener("change", sync);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      reducedMotion.removeEventListener("change", sync);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full" />;
}
