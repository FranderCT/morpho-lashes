/**
 * Genera los GIF animados de los correos (public/email) con las mismas mariposas del hero.
 * Uso: pnpm email:assets  (requiere ffmpeg instalado).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { FOREWING, HINDWING, VEINS } from "../components/landing/butterfly-shape";
import { LOGO_LAYOUTS } from "../components/logo-paths";

/** sharp ya viene instalado con Next (lo usa para optimizar imágenes); se resuelve desde ahí. */
type Sharp = (input: Buffer) => { png(): { toFile(file: string): Promise<unknown> } };
const nextRequire = createRequire(createRequire(import.meta.url).resolve("next/package.json"));
const sharp = nextRequire("sharp") as Sharp;

const MAIN = "#5c3d2e";
const SUB = "#8a6450";
const FPS = 15;
const FRAMES = 60;
const TAU = Math.PI * 2;

/**
 * Cada mariposa recorre una elipse cerrada y aletea un número entero de veces,
 * así el GIF se repite sin saltos.
 */
type Flight = {
  /** Centro y radios de la órbita, en px. */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  size: number;
  alpha: number;
  phase: number;
  direction: 1 | -1;
  flaps: number;
};

type Scene = { file: string; width: number; height: number; flights: Flight[]; logoWidth?: number };

const SCENES: Scene[] = [
  {
    file: "hero.gif",
    width: 900,
    height: 360,
    logoWidth: 300,
    flights: [
      { cx: 140, cy: 130, rx: 70, ry: 48, size: 52, alpha: 0.85, phase: 0, direction: 1, flaps: 6 },
      { cx: 190, cy: 270, rx: 80, ry: 32, size: 28, alpha: 0.55, phase: 2.2, direction: -1, flaps: 8 },
      { cx: 760, cy: 235, rx: 62, ry: 58, size: 46, alpha: 0.8, phase: 3.6, direction: -1, flaps: 6 },
      { cx: 725, cy: 90, rx: 85, ry: 28, size: 25, alpha: 0.5, phase: 1.1, direction: 1, flaps: 9 },
      { cx: 450, cy: 48, rx: 150, ry: 16, size: 17, alpha: 0.4, phase: 4.4, direction: 1, flaps: 10 },
    ],
  },
  {
    file: "butterflies.gif",
    width: 900,
    height: 150,
    flights: [
      { cx: 230, cy: 78, rx: 95, ry: 26, size: 27, alpha: 0.6, phase: 0.8, direction: 1, flaps: 8 },
      { cx: 475, cy: 66, rx: 70, ry: 22, size: 36, alpha: 0.8, phase: 3.1, direction: -1, flaps: 6 },
      { cx: 700, cy: 82, rx: 90, ry: 24, size: 20, alpha: 0.45, phase: 5, direction: 1, flaps: 9 },
    ],
  },
];

function butterfly(flight: Flight, t: number) {
  const angle = flight.phase + flight.direction * TAU * t;
  const flap = TAU * flight.flaps * t + flight.phase;
  const x = flight.cx + flight.rx * Math.cos(angle);
  // El vaivén vertical sigue al aleteo.
  const y = flight.cy + flight.ry * Math.sin(angle) - Math.sin(flap) * flight.size * 0.08;
  const heading = Math.atan2(
    flight.direction * flight.ry * Math.cos(angle),
    -flight.direction * flight.rx * Math.sin(angle),
  );
  // Aleteo visto desde arriba: las alas se estrechan al subir.
  const open = 0.18 + 0.82 * Math.abs(Math.cos(flap / 2));
  const s = flight.size;
  // Los trazos van escalados; el grosor se compensa para que la línea no se deforme.
  const stroke = (width: number) => `stroke="${MAIN}" stroke-width="${width}" vector-effect="non-scaling-stroke" stroke-linecap="round"`;
  const wings = [-1, 1]
    .map(
      (side) => `<g transform="scale(${side * open * s} ${s})">
        <path d="${FOREWING}" fill="${SUB}" fill-opacity="0.22" ${stroke(1.8)}/>
        <path d="${HINDWING}" fill="${SUB}" fill-opacity="0.22" ${stroke(1.8)}/>
        <path d="${VEINS}" fill="none" stroke-opacity="0.55" ${stroke(1.2)}/>
      </g>`,
    )
    .join("");
  const antennae = [-1, 1]
    .map((side) => `M0 ${-s * 0.2}Q${side * s * 0.05} ${-s * 0.5} ${side * s * 0.24} ${-s * 0.62}`)
    .join("");
  return `<g opacity="${flight.alpha}" transform="translate(${x} ${y}) rotate(${(heading * 180) / Math.PI + 90})">
    ${wings}
    <path d="M0 ${-s * 0.2}L0 ${s * 0.32}" stroke="${MAIN}" stroke-width="${Math.max(2.4, s * 0.07)}" stroke-linecap="round"/>
    <path d="${antennae}" fill="none" stroke="${MAIN}" stroke-width="1.3" stroke-linecap="round"/>
  </g>`;
}

function logo(scene: Scene) {
  if (!scene.logoWidth) return "";
  const { viewBox, main, sub } = LOGO_LAYOUTS.stacked;
  const [, , width, height] = viewBox.split(/\s+/).map(Number);
  const scaledHeight = (scene.logoWidth * height) / width;
  return `<svg x="${(scene.width - scene.logoWidth) / 2}" y="${(scene.height - scaledHeight) / 2}" width="${scene.logoWidth}" height="${scaledHeight}" viewBox="${viewBox}">
    <path d="${main}" fill="${MAIN}"/><path d="${sub}" fill="${SUB}"/>
  </svg>`;
}

async function main() {
  const output = path.join(process.cwd(), "public/email");
  mkdirSync(output, { recursive: true });

  for (const scene of SCENES) {
    const frames = mkdtempSync(path.join(tmpdir(), "morpho-gif-"));
    for (let frame = 0; frame < FRAMES; frame++) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}">
        <rect width="100%" height="100%" fill="#ffffff"/>
        ${logo(scene)}
        ${scene.flights.map((flight) => butterfly(flight, frame / FRAMES)).join("")}
      </svg>`;
      await sharp(Buffer.from(svg)).png().toFile(path.join(frames, `${String(frame).padStart(3, "0")}.png`));
    }
    const file = path.join(output, scene.file);
    execFileSync("ffmpeg", [
      "-y", "-loglevel", "error",
      "-framerate", String(FPS),
      "-i", path.join(frames, "%03d.png"),
      "-vf", "split[a][b];[a]palettegen=max_colors=48:reserve_transparent=0[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
      "-loop", "0",
      file,
    ]);
    rmSync(frames, { recursive: true, force: true });
    console.log(`${scene.file}: ${Math.round(statSync(file).size / 1024)} KB`);
  }
}

void main();
