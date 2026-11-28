"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, ImageUp, X } from "lucide-react";
import { fetchAppointmentSlots } from "@/app/dashboard/appointments/types";
import { FormDialogContent } from "@/components/form-dialog";
import { FormAlert } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { formatWeekRange, longDateFormatter, timeFormatter } from "@/lib/format-date";
import {
  getMondayOfWeek,
  resolveScheduleForWeek,
  suggestWeekStart,
  type RawScheduleItem,
} from "@/lib/schedule-week";
import { cn } from "@/lib/utils";

const WEEKDAY_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
/** Lado máximo de la foto que se envía a la IA: suficiente para leer texto y mucho más liviana. */
const MAX_IMAGE_SIDE = 2048;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const ERROR_MESSAGES: Record<string, string> = {
  ASSISTANT_NOT_CONFIGURED: "La IA no está configurada: falta DEEPSEEK_API_KEY en el servidor.",
  ASSISTANT_AUTH_ERROR: "La clave de DeepSeek no es válida o no tiene saldo. Revisa DEEPSEEK_API_KEY.",
  ASSISTANT_TIMEOUT: "La IA tardó demasiado en responder. Intenta de nuevo.",
  ASSISTANT_PROVIDER_ERROR: "DeepSeek no pudo leer la imagen. Intenta de nuevo o prueba con otra foto.",
  INVALID_INPUT: "Ese archivo no es una imagen válida o es demasiado grande.",
};

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Reduce la foto a MAX_IMAGE_SIDE y la pasa a JPEG; si el navegador no puede, la envía tal cual. */
async function prepareImage(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no-canvas");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.9);
  } catch {
    return readAsDataUrl(file);
  }
}

type Phase = "pick" | "analyzing" | "review";

/**
 * Importa horarios desde una foto (historia «Citas disponibles», flyer, nota…): DeepSeek lee días y
 * horas, se elige la semana (sugerida por los números de día si la imagen los trae) y se revisa
 * la lista antes de crear. Las horas pasadas y las que ya existen se marcan y no se importan.
 */
export function ImportScheduleDialog({ onImported }: { onImported?: (firstDate: Date, created: number) => void }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("pick");
  const [preview, setPreview] = useState<string | null>(null);
  const [items, setItems] = useState<RawScheduleItem[]>([]);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const { data: existingSlots } = useQuery({
    queryKey: ["appointment-slots"],
    queryFn: fetchAppointmentSlots,
    enabled: open,
  });

  function reset() {
    setPhase("pick");
    setPreview(null);
    setItems([]);
    setRemoved(new Set());
    setError(null);
    setDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      reset();
      importMutation.reset();
    }
  }

  const importMutation = useMutation({
    mutationFn: async (startAts: string[]) => {
      const response = await fetch("/api/appointments/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAts }),
      });
      if (!response.ok) throw new Error("No se pudieron crear los horarios. Intenta de nuevo.");
      return (await response.json()) as { created: number; skipped: number };
    },
    onSuccess: (result, startAts) => {
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
      const first = startAts.map((value) => new Date(value)).sort((a, b) => a.getTime() - b.getTime())[0];
      handleOpenChange(false);
      if (first) onImported?.(first, result.created);
    },
  });

  async function analyze(file: File) {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Usa una imagen PNG, JPG, WEBP o GIF.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("La imagen pesa más de 25 MB. Usa una captura más liviana.");
      return;
    }
    setError(null);
    setPhase("analyzing");
    try {
      const imageDataUrl = await prepareImage(file);
      setPreview(imageDataUrl);
      const response = await fetch("/api/appointments/schedule-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl }),
      });
      const body = (await response.json().catch(() => null)) as { error?: string; items?: RawScheduleItem[] } | null;
      if (!response.ok || !body?.items) {
        throw new Error(ERROR_MESSAGES[body?.error ?? ""] ?? "No se pudo leer la imagen. Prueba con una foto más clara.");
      }
      if (body.items.length === 0) {
        throw new Error("No encontramos horarios en la imagen. Prueba con una foto más clara o recortada.");
      }
      setItems(body.items);
      setRemoved(new Set());
      setWeekStart(suggestWeekStart(body.items));
      setPhase("review");
    } catch (analyzeError) {
      setPhase("pick");
      setPreview(null);
      setError(analyzeError instanceof Error ? analyzeError.message : "No se pudo leer la imagen.");
    }
  }

  function pickFile(file: File | null | undefined) {
    if (file && phase === "pick") void analyze(file);
  }

  // Pegar una captura con Ctrl/Cmd+V mientras el diálogo espera la imagen.
  useEffect(() => {
    if (!open || phase !== "pick") return;
    function handlePaste(event: ClipboardEvent) {
      const file = [...(event.clipboardData?.files ?? [])].find((candidate) => candidate.type.startsWith("image/"));
      if (file) {
        event.preventDefault();
        void analyze(file);
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [open, phase]);

  const existingTimes = useMemo(
    () => new Set((existingSlots ?? []).map((slot) => new Date(slot.startAt).getTime())),
    [existingSlots],
  );

  const rows = useMemo(
    () =>
      resolveScheduleForWeek(items, weekStart)
        .map((item, index) => {
          const date = new Date(item.startAt);
          const status = item.isPast ? "past" : existingTimes.has(date.getTime()) ? "duplicate" : "ok";
          return { ...item, index, date, status } as const;
        })
        .filter((row) => !removed.has(row.index))
        .sort((a, b) => a.date.getTime() - b.date.getTime()),
    [items, weekStart, existingTimes, removed],
  );
  const importable = rows.filter((row) => row.status === "ok");
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const thisMonday = getMondayOfWeek(new Date());

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="size-10 rounded-full"
            aria-label="Importar horarios desde una foto"
            title="Importar desde foto"
          />
        }
      >
        <ImageUp className="size-4" />
      </DialogTrigger>
      <FormDialogContent
        formId="import-schedule-form"
        title="Importar horarios desde una foto"
        description={
          phase === "review"
            ? "Revisa lo que leyó la IA. Puedes cambiar la semana y quitar horarios antes de importar."
            : "Sube la captura de tu historia de «Citas disponibles» (o cualquier foto con días y horas). La IA la lee por ti."
        }
        className="sm:max-w-xl"
        submitLabel={
          importable.length > 0
            ? `Importar ${importable.length} horario${importable.length === 1 ? "" : "s"}`
            : undefined
        }
        pendingLabel="Importando…"
        isPending={importMutation.isPending}
        error={importMutation.error?.message}
        onCancel={() => handleOpenChange(false)}
        onSubmit={
          phase === "review" && importable.length > 0
            ? () => importMutation.mutate(importable.map((row) => row.startAt))
            : undefined
        }
      >
        {phase !== "review" ? (
          <div className="flex flex-col gap-4">
            <label
              htmlFor="schedule-image"
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                pickFile(event.dataTransfer.files[0]);
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors hover:border-primary hover:bg-primary/[0.04]",
                dragging && "border-primary bg-primary/[0.06]",
                phase === "analyzing" && "pointer-events-none",
              )}
            >
              {phase === "analyzing" && preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="max-h-40 rounded-lg object-contain opacity-60" />
              ) : (
                <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ImageUp className="size-5" />
                </span>
              )}
              <span className="flex flex-col gap-1">
                <span className="inline-flex items-center justify-center gap-2 text-[15px] font-medium">
                  {phase === "analyzing" && <Spinner className="size-4" />}
                  {phase === "analyzing" ? "Leyendo la imagen con IA…" : "Elige, arrastra o pega la captura"}
                </span>
                <span className="text-[13px] text-muted-foreground">
                  {phase === "analyzing" ? "Suele tardar unos segundos" : "PNG, JPG, WEBP o GIF · también con Ctrl/⌘ + V"}
                </span>
              </span>
              <input
                id="schedule-image"
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                onChange={(event) => pickFile(event.target.files?.[0])}
                disabled={phase === "analyzing"}
                className="sr-only"
              />
            </label>
            {error && <FormAlert message={error} />}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex gap-4">
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt="Imagen importada"
                  className="hidden h-36 w-24 shrink-0 rounded-lg border object-cover object-top sm:block"
                />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">Semana</p>
                  <button
                    type="button"
                    className="text-[13px] font-medium text-primary hover:underline"
                    onClick={reset}
                  >
                    Usar otra imagen
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Semana anterior"
                    disabled={weekStart.getTime() <= thisMonday.getTime()}
                    onClick={() => setWeekStart((current) => addDays(current, -7))}
                  >
                    <ChevronLeft className="size-5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Semana siguiente"
                    onClick={() => setWeekStart((current) => addDays(current, 7))}
                  >
                    <ChevronRight className="size-5" />
                  </Button>
                  <span className="ml-1 text-[15px] capitalize tabular-nums">{formatWeekRange(weekStart)}</span>
                </div>
                <div className="grid grid-cols-7 gap-1" aria-hidden="true">
                  {weekDays.map((day, index) => {
                    const hasItems = importable.some((row) => sameDay(row.date, day));
                    return (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          "flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px]",
                          hasItems ? "bg-primary/10 text-primary" : "bg-muted/70 text-muted-foreground",
                        )}
                      >
                        <span className="font-medium">{WEEKDAY_SHORT[index]}</span>
                        <span className={cn("text-sm tabular-nums", hasItems ? "font-medium" : "text-foreground")}>
                          {day.getDate()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {rows.length === 0 ? (
              <p className="rounded-xl bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
                No queda ningún horario para importar.
              </p>
            ) : (
              <div className="max-h-64 divide-y overflow-y-auto rounded-xl border">
                {rows.map((row) => (
                  <div key={row.index} className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
                    <div className="flex min-w-0 flex-col">
                      <span className={cn("text-sm", row.status !== "ok" && "text-muted-foreground line-through")}>
                        <span className="capitalize">{longDateFormatter.format(row.date)}</span>
                        <span className="font-medium tabular-nums"> · {timeFormatter.format(row.date)}</span>
                      </span>
                      {row.status !== "ok" && (
                        <span className="text-xs text-muted-foreground">
                          {row.status === "past" ? "Esa hora ya pasó" : "Ya existe en tu agenda"}
                        </span>
                      )}
                    </div>
                    {row.status === "ok" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0 rounded-full text-muted-foreground"
                        aria-label="Quitar horario"
                        onClick={() => setRemoved((current) => new Set(current).add(row.index))}
                      >
                        <X className="size-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {rows.length > importable.length && (
              <p className="-mt-2 text-xs text-muted-foreground">
                Los horarios tachados no se importan.
              </p>
            )}
          </div>
        )}
      </FormDialogContent>
    </Dialog>
  );
}
