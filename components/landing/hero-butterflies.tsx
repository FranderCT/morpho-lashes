"use client";

import { useEffect, useRef } from "react";

/*
 * Fondo animado del hero: unas pocas mariposas morpho (azul iridiscente con borde oscuro) que vuelan alrededor del texto.
 * Coordenadas de las alas en unidades (1 ≈ envergadura de un lado); el cuerpo va en el eje Y, cabeza hacia -Y.
 */
/** Silueta de cada ala: la delantera con la punta marcada y la trasera con el borde ondulado. */
const WINGS = [
  {
    edge: "M.04-.14C.22-.56.62-.86 1.08-.78C1.1-.62.96-.52.94-.4C.92-.24.9-.1.76.02C.52.09.24.07.04.04Z",
    blue: "M.05-.11C.22-.46.5-.67.82-.66C.9-.52.83-.37.81-.25C.79-.13.75-.07.68-.03C.46.04.22.04.05.02Z",
  },
  {
    edge: "M.04 0C.3-.02.66.04.76.2Q.86.34.74.42Q.79.56.62.6Q.61.75.45.72Q.34.83.24.68C.12.54.06.34.04.16Z",
    blue: "M.05.03C.3.01.56.07.64.21C.7.34.62.47.49.55C.37.64.24.6.18.49C.1.37.07.24.05.13Z",
  },
];
const VEINS = "M.06-.09C.28-.34.48-.47.74-.54M.07-.05C.32-.19.52-.22.74-.2M.07.08C.26.14.42.24.52.4";
/** Puntos blancos del borde: x, y, radio. */
const SPOTS = [
  [0.95, -0.7, 0.024],
  [0.89, -0.54, 0.02],
  [0.87, -0.39, 0.017],
  [0.85, -0.23, 0.015],
  [0.71, 0.32, 0.016],
  [0.65, 0.48, 0.016],
  [0.53, 0.63, 0.015],
  [0.37, 0.68, 0.014],
];
const DARK = "#1c120e";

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
    const base = width < 640 ? 16 : 24;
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

    const wings = WINGS.map(({ edge, blue }) => ({ edge: new Path2D(edge), blue: new Path2D(blue) }));
    const veins = new Path2D(VEINS);
    const spots = new Path2D();
    for (const [x, y, radius] of SPOTS) {
      spots.moveTo(x + radius, y);
      spots.arc(x, y, radius, 0, Math.PI * 2);
    }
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
      Math.hypot((b.x - width / 2) / Math.min(width * 0.42, 500), (b.y - height / 2) / (height * 0.42));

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
      const alpha = (0.65 + b.depth * 0.35) * (0.18 + 0.82 * clamp((textDistance(b) - 0.6) / 0.5));
      // Aleteo visto desde arriba: las alas se estrechan al subir.
      const open = 0.18 + 0.82 * Math.abs(Math.cos(b.flap / 2));
      const s = b.size;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.heading + Math.PI / 2);
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";

      for (const side of [-1, 1]) {
        // Se transforma el trazo y no el contexto para que el grosor de línea no se deforme.
        const matrix = new DOMMatrix().scale(side * open * s, s);
        const place = (source: Path2D) => {
          const path = new Path2D();
          path.addPath(source, matrix);
          return path;
        };
        // Iridiscencia: el brillo se desplaza por el ala según el aleteo.
        const shine = ctx.createRadialGradient(
          side * s * open * (0.25 + 0.4 * open), -s * 0.3, 0,
          side * s * open * 0.35, -s * 0.1, s * 0.95,
        );
        shine.addColorStop(0, open > 0.6 ? "#9beaff" : "#4fb4ff");
        shine.addColorStop(0.4, "#1595ff");
        shine.addColorStop(1, "#0a35b0");

        for (const wing of wings) {
          ctx.fillStyle = DARK;
          ctx.fill(place(wing.edge));
          ctx.fillStyle = shine;
          ctx.fill(place(wing.blue));
        }
        ctx.strokeStyle = "rgb(6 20 70 / 40%)";
        ctx.lineWidth = 0.8;
        ctx.stroke(place(veins));
        ctx.fillStyle = "#ffffff";
        ctx.fill(place(spots));
      }

      // Cuerpo y antenas.
      ctx.strokeStyle = DARK;
      ctx.lineWidth = Math.max(1.8, s * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.2);
      ctx.lineTo(0, s * 0.34);
      ctx.stroke();
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(0, -s * 0.2);
        ctx.quadraticCurveTo(side * s * 0.05, -s * 0.5, side * s * 0.24, -s * 0.64);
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
