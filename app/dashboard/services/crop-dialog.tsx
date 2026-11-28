"use client";

import { ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";
import { FormDialogContent } from "@/components/form-dialog";
import type { CropArea } from "@/lib/optimize-image";

/** Proporción con la que se muestran las fotos en las tarjetas de servicio. */
const ASPECT = 4 / 3;
const MAX_ZOOM = 4;
/** Cuánto mueve cada flecha del teclado, como fracción del recorte. */
const KEY_STEP = 0.05;

type Size = { width: number; height: number };
/** Centro del recorte como fracción de la foto, y acercamiento. */
type View = { x: number; y: number; zoom: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Zona de la foto original (en píxeles) que queda dentro del marco, sin salirse de sus bordes. */
function cropArea(size: Size, view: View): CropArea {
  const width = Math.min(size.width, size.height * ASPECT) / view.zoom;
  const height = width / ASPECT;
  return {
    x: clamp(view.x * size.width - width / 2, 0, Math.max(0, size.width - width)),
    y: clamp(view.y * size.height - height / 2, 0, Math.max(0, size.height - height)),
    width,
    height,
  };
}

/** Diálogo para encuadrar la foto de un servicio: arrastrar para mover; control, pellizco o teclas para acercar. */
export function CropDialog({
  src,
  isPending,
  error,
  onCancel,
  onCrop,
  onUnreadable,
}: {
  src: string;
  isPending: boolean;
  error?: string | null;
  onCancel: () => void;
  onCrop: (area: CropArea) => void;
  /** El navegador no pudo abrir el archivo. */
  onUnreadable: () => void;
}) {
  const [size, setSize] = useState<Size | null>(null);
  const [view, setView] = useState<View>({ x: 0.5, y: 0.5, zoom: 1 });
  /** Dedos o puntero apoyados sobre el marco. */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const area = size ? cropArea(size, view) : null;

  /** Mueve el recorte; `dx` y `dy` son fracciones de su ancho y alto. */
  function pan(dx: number, dy: number) {
    if (!size) return;
    setView((current) => {
      // Se parte del recorte ya ajustado a los bordes para que no haya «zona muerta» al volver.
      const from = cropArea(size, current);
      const next = {
        ...current,
        x: (from.x + from.width * (0.5 + dx)) / size.width,
        y: (from.y + from.height * (0.5 + dy)) / size.height,
      };
      const to = cropArea(size, next);
      return { ...next, x: (to.x + to.width / 2) / size.width, y: (to.y + to.height / 2) / size.height };
    });
  }

  function zoomBy(factor: number) {
    setView((current) => ({ ...current, zoom: clamp(current.zoom * factor, 1, MAX_ZOOM) }));
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const point = { x: event.clientX, y: event.clientY };
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, point);

    if (other) {
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      if (before > 0) zoomBy(Math.hypot(point.x - other.x, point.y - other.y) / before);
      return;
    }
    const { clientWidth, clientHeight } = event.currentTarget;
    pan((previous.x - point.x) / clientWidth, (previous.y - point.y) / clientHeight);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => pan(-KEY_STEP, 0),
      ArrowRight: () => pan(KEY_STEP, 0),
      ArrowUp: () => pan(0, -KEY_STEP),
      ArrowDown: () => pan(0, KEY_STEP),
      "+": () => zoomBy(1.1),
      "-": () => zoomBy(1 / 1.1),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  const release = (event: React.PointerEvent) => void pointers.current.delete(event.pointerId);

  return (
    <FormDialogContent
      title="Recortar foto"
      description="Arrastra la foto para encuadrarla. Así se verá en la página de servicios."
      formId="crop-service-image"
      submitLabel="Usar recorte"
      pendingLabel="Optimizando…"
      isPending={isPending}
      canSubmit={!!area}
      error={error}
      onCancel={onCancel}
      onSubmit={() => area && onCrop(area)}
    >
      <div
        role="group"
        aria-label="Encuadre de la foto. Flechas para mover, más y menos para acercar o alejar."
        tabIndex={0}
        className="relative aspect-4/3 w-full cursor-grab touch-none overflow-hidden rounded-2xl bg-muted outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={handleKeyDown}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={
            size && area
              ? {
                  width: `${(size.width / area.width) * 100}%`,
                  left: `${(-area.x / area.width) * 100}%`,
                  top: `${(-area.y / area.height) * 100}%`,
                }
              : { visibility: "hidden" }
          }
          onLoad={(event) =>
            setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })
          }
          onError={onUnreadable}
        />
      </div>

      <div className="flex items-center gap-3 text-muted-foreground">
        <ZoomOut aria-hidden className="size-5 shrink-0" />
        <input
          type="range"
          aria-label="Acercamiento"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={view.zoom}
          onChange={(event) => setView((current) => ({ ...current, zoom: Number(event.target.value) }))}
          className="h-8 w-full accent-primary"
        />
        <ZoomIn aria-hidden className="size-5 shrink-0" />
      </div>
    </FormDialogContent>
  );
}
