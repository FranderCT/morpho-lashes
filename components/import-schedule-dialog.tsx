"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ImageUp, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  getMondayOfWeek,
  resolveScheduleForWeek,
  type RawScheduleItem,
} from "@/lib/schedule-week";

const DAY_LABELS: Record<string, string> = {
  LUNES: "Lunes",
  MARTES: "Martes",
  MIERCOLES: "Miércoles",
  JUEVES: "Jueves",
  VIERNES: "Viernes",
  SABADO: "Sábado",
  DOMINGO: "Domingo",
};

const timeFormatter = new Intl.DateTimeFormat("es", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInputValue(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function ImportScheduleDialog() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [rawItems, setRawItems] = useState<RawScheduleItem[] | null>(null);
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const [weekStart, setWeekStart] = useState(() =>
    toDateInputValue(getMondayOfWeek(new Date()))
  );
  const [error, setError] = useState<string | null>(null);

  const analyzeMutation = useMutation({
    mutationFn: async (file: File) => {
      const imageDataUrl = await fileToDataUrl(file);
      const response = await fetch("/api/appointments/schedule-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl }),
      });
      if (!response.ok) {
        throw new Error(
          "No se pudo leer la imagen. Probá con una foto más clara."
        );
      }
      const data = await response.json();
      return data.items as RawScheduleItem[];
    },
    onSuccess: (result) => {
      setError(null);
      setExcluded(new Set());
      setRawItems(result);
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    },
  });

  const importMutation = useMutation({
    mutationFn: async (startAts: string[]) => {
      const response = await fetch("/api/appointments/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAts }),
      });
      if (!response.ok) throw new Error("No se pudieron crear los horarios.");
    },
    onSuccess: () => {
      handleOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  const resolvedItems = useMemo(() => {
    if (!rawItems) return null;
    const monday = getMondayOfWeek(parseDateInputValue(weekStart));
    return resolveScheduleForWeek(rawItems, monday);
  }, [rawItems, weekStart]);

  const visibleItems = useMemo(
    () =>
      (resolvedItems ?? [])
        .map((item, index) => ({ ...item, index }))
        .filter((item) => !excluded.has(item.index)),
    [resolvedItems, excluded]
  );

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setRawItems(null);
      setExcluded(new Set());
      setError(null);
      setWeekStart(toDateInputValue(getMondayOfWeek(new Date())));
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setRawItems(null);
    analyzeMutation.mutate(file);
  }

  function removeItem(index: number) {
    setExcluded((current) => new Set(current).add(index));
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>
        <ImageUp className="size-4" />
        Importar desde foto
      </DialogTrigger>
      <DialogContent className="gap-6 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Importar horarios desde una foto</DialogTitle>
          <DialogDescription>
            Sube la captura de tu historia de &ldquo;Citas disponibles&rdquo;.
            La IA lee los días y horas; elige la semana y revisa que todo esté
            correcto antes de confirmar.
          </DialogDescription>
        </DialogHeader>

        {!rawItems && (
          <div className="flex flex-col gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              disabled={analyzeMutation.isPending}
              className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium"
            />
            {analyzeMutation.isPending && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner />
                Leyendo la imagen…
              </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        )}

        {rawItems && (
          <div className="flex flex-col gap-4">
            <Field className="max-w-[220px]">
              <FieldLabel htmlFor="week-start">Semana del (lunes)</FieldLabel>
              <Input
                id="week-start"
                type="date"
                value={weekStart}
                onChange={(event) => setWeekStart(event.target.value)}
                className="h-10"
              />
            </Field>

            {visibleItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No queda ningún horario para importar.
              </p>
            ) : (
              <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                {visibleItems.map((item) => {
                  const date = new Date(item.startAt);
                  return (
                    <div
                      key={item.index}
                      className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium">
                          {DAY_LABELS[item.day] ?? item.day}{" "}
                          <span className="font-normal text-muted-foreground">
                            · {timeFormatter.format(date)}
                          </span>
                        </span>
                        {item.isPast && (
                          <span className="flex items-center gap-1 text-xs text-amber-600">
                            <AlertTriangle className="size-3" />
                            Esa hora ya pasó
                          </span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() => removeItem(item.index)}
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
            <Badge variant="secondary" className="w-fit">
              {visibleItems.length} horario(s) para importar
            </Badge>
          </div>
        )}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancelar
          </DialogClose>
          {visibleItems.length > 0 && (
            <Button
              type="button"
              disabled={importMutation.isPending}
              onClick={() =>
                importMutation.mutate(visibleItems.map((item) => item.startAt))
              }
            >
              {importMutation.isPending ? (
                <Spinner data-icon="inline-start" />
              ) : null}
              Confirmar e importar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
