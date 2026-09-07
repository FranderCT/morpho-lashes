"use client";

import { useMemo, useReducer, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ImageUp,
  X,
} from "lucide-react";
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
import { Spinner } from "@/components/ui/spinner";
import {
  formatWeekRange,
  longDateFormatter,
  timeFormatter,
} from "@/lib/format-date";
import {
  getMondayOfWeek,
  resolveScheduleForWeek,
  type RawScheduleItem,
} from "@/lib/schedule-week";

const WEEKDAY_SHORT = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"] as const;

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

function shiftWeekStart(weekStart: string, days: number): string {
  const next = parseDateInputValue(weekStart);
  next.setDate(next.getDate() + days);
  return toDateInputValue(getMondayOfWeek(next));
}

function weekDaysFromMonday(weekStart: string): Date[] {
  const monday = parseDateInputValue(weekStart);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return day;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

type DialogState = {
  open: boolean;
  rawItems: RawScheduleItem[] | null;
  excluded: Set<number>;
  weekStart: string;
  error: string | null;
  isAnalyzing: boolean;
};

type DialogAction =
  | { type: "open-change"; open: boolean }
  | { type: "set-week-start"; weekStart: string }
  | { type: "analyze-start" }
  | { type: "analyze-success"; items: RawScheduleItem[] }
  | { type: "analyze-error"; message: string }
  | { type: "exclude"; index: number };

function initialDialogState(): DialogState {
  return {
    open: false,
    rawItems: null,
    excluded: new Set(),
    weekStart: toDateInputValue(getMondayOfWeek(new Date())),
    error: null,
    isAnalyzing: false,
  };
}

function dialogReducer(state: DialogState, action: DialogAction): DialogState {
  switch (action.type) {
    case "open-change":
      if (!action.open) return initialDialogState();
      return { ...state, open: true };
    case "set-week-start":
      return { ...state, weekStart: action.weekStart };
    case "analyze-start":
      return {
        ...state,
        error: null,
        rawItems: null,
        isAnalyzing: true,
      };
    case "analyze-success":
      return {
        ...state,
        isAnalyzing: false,
        error: null,
        excluded: new Set(),
        rawItems: action.items,
      };
    case "analyze-error":
      return {
        ...state,
        isAnalyzing: false,
        error: action.message,
      };
    case "exclude":
      return {
        ...state,
        excluded: new Set(state.excluded).add(action.index),
      };
    default:
      return state;
  }
}

export function ImportScheduleDialog() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [state, dispatch] = useReducer(dialogReducer, undefined, initialDialogState);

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
      dispatch({ type: "open-change", open: false });
      if (fileInputRef.current) fileInputRef.current.value = "";
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  const resolvedItems = useMemo(() => {
    if (!state.rawItems) return null;
    const monday = getMondayOfWeek(parseDateInputValue(state.weekStart));
    return resolveScheduleForWeek(state.rawItems, monday);
  }, [state.rawItems, state.weekStart]);

  const visibleItems = useMemo(() => {
    const items: Array<
      NonNullable<typeof resolvedItems>[number] & { index: number }
    > = [];
    for (const [index, item] of (resolvedItems ?? []).entries()) {
      if (!state.excluded.has(index)) {
        items.push({ ...item, index });
      }
    }
    return items;
  }, [resolvedItems, state.excluded]);

  function handleOpenChange(nextOpen: boolean) {
    dispatch({ type: "open-change", open: nextOpen });
    if (!nextOpen && fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function analyzeFile(file: File) {
    dispatch({ type: "analyze-start" });
    try {
      const imageDataUrl = await fileToDataUrl(file);
      const response = await fetch("/api/appointments/schedule-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        const messages: Record<string, string> = {
          ASSISTANT_NOT_CONFIGURED:
            "La IA no está configurada. Revisá las variables de entorno.",
          ASSISTANT_AUTH_ERROR:
            "La credencial de la IA no es válida. Revisá DEEPSEEK_API_KEY.",
          ASSISTANT_TIMEOUT:
            "La IA tardó demasiado en responder. Intentá nuevamente.",
          ASSISTANT_PROVIDER_ERROR:
            "El servicio de IA no pudo procesar la imagen. Intentá nuevamente.",
        };
        throw new Error(
          messages[body?.error ?? ""] ??
            "No se pudo leer la imagen. Probá con una foto más clara."
        );
      }
      const data = await response.json();
      dispatch({
        type: "analyze-success",
        items: data.items as RawScheduleItem[],
      });
    } catch (analyzeError) {
      dispatch({
        type: "analyze-error",
        message:
          analyzeError instanceof Error
            ? analyzeError.message
            : "No se pudo leer la imagen.",
      });
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    void analyzeFile(file);
  }

  return (
    <Dialog open={state.open} onOpenChange={handleOpenChange}>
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

        {!state.rawItems && (
          <div className="flex flex-col gap-3">
            <Field>
              <FieldLabel htmlFor="schedule-image">Imagen del horario</FieldLabel>
              <input
                id="schedule-image"
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                disabled={state.isAnalyzing}
                aria-label="Subir imagen del horario"
                className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium"
              />
            </Field>
            {state.isAnalyzing && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner />
                Leyendo la imagen…
              </div>
            )}
            {state.error && (
              <p className="text-sm text-destructive">{state.error}</p>
            )}
          </div>
        )}

        {state.rawItems && (
          <div className="flex flex-col gap-4">
            <Field>
              <FieldLabel>Semana a importar</FieldLabel>
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Semana anterior"
                      onClick={() =>
                        dispatch({
                          type: "set-week-start",
                          weekStart: shiftWeekStart(state.weekStart, -7),
                        })
                      }
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        dispatch({
                          type: "set-week-start",
                          weekStart: toDateInputValue(
                            getMondayOfWeek(new Date())
                          ),
                        })
                      }
                    >
                      Esta semana
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Semana siguiente"
                      onClick={() =>
                        dispatch({
                          type: "set-week-start",
                          weekStart: shiftWeekStart(state.weekStart, 7),
                        })
                      }
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                  <span className="text-sm font-medium capitalize tabular-nums">
                    {formatWeekRange(parseDateInputValue(state.weekStart))}
                  </span>
                </div>

                <div
                  className="grid grid-cols-7 gap-1.5"
                  aria-hidden="true"
                >
                  {weekDaysFromMonday(state.weekStart).map((day, index) => (
                    <div
                      key={toDateInputValue(day)}
                      className="flex flex-col items-center gap-0.5 rounded-md border border-border/70 bg-muted/40 py-2 text-xs"
                    >
                      <span className="font-medium text-muted-foreground">
                        {WEEKDAY_SHORT[index]}
                      </span>
                      <span className="tabular-nums text-foreground">
                        {day.getDate()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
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
                        <span className="text-sm font-medium capitalize">
                          {longDateFormatter.format(date)}{" "}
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
                        aria-label="Quitar horario"
                        onClick={() =>
                          dispatch({ type: "exclude", index: item.index })
                        }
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
