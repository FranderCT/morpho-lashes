"use client";

import { useMemo, useReducer, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ChevronLeft, ChevronRight, ImageUp, X } from "lucide-react";
import { FormDialogContent } from "@/components/form-dialog";
import { FormAlert } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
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

const WEEKDAY_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;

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
  | { type: "exclude"; index: number }
  | { type: "reset-image" };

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
    case "reset-image":
      return { ...state, rawItems: null, excluded: new Set(), error: null, isAnalyzing: false };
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

  const itemDayKeys = new Set(visibleItems.map((item) => toDateInputValue(new Date(item.startAt))));

  return (
    <Dialog open={state.open} onOpenChange={handleOpenChange}>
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
        description="Sube la captura de tu historia de «Citas disponibles». La IA lee los días y horas; revisa que todo esté bien antes de importar."
        submitLabel={visibleItems.length > 0 ? `Importar ${visibleItems.length} horario${visibleItems.length === 1 ? "" : "s"}` : undefined}
        pendingLabel="Importando…"
        isPending={importMutation.isPending}
        error={importMutation.error?.message}
        onCancel={() => handleOpenChange(false)}
        onSubmit={
          visibleItems.length > 0
            ? () => importMutation.mutate(visibleItems.map((item) => item.startAt))
            : undefined
        }
      >
        {!state.rawItems ? (
          <div className="flex flex-col gap-4">
            <label
              htmlFor="schedule-image"
              className={cn(
                "flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors hover:border-primary hover:bg-primary/[0.04]",
                state.isAnalyzing && "pointer-events-none opacity-70",
              )}
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                {state.isAnalyzing ? <Spinner className="size-5" /> : <ImageUp className="size-5" />}
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-[15px] font-medium">
                  {state.isAnalyzing ? "Leyendo la imagen…" : "Elige la captura del horario"}
                </span>
                <span className="text-[13px] text-muted-foreground">PNG, JPG, WEBP o GIF</span>
              </span>
              <input
                id="schedule-image"
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                disabled={state.isAnalyzing}
                className="sr-only"
              />
            </label>
            {state.error && <FormAlert message={state.error} />}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">Semana a importar</p>
                <button
                  type="button"
                  className="text-[13px] font-medium text-primary hover:underline"
                  onClick={() => {
                    if (fileInputRef.current) fileInputRef.current.value = "";
                    dispatch({ type: "reset-image" });
                  }}
                >
                  Usar otra imagen
                </button>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-full px-4"
                  onClick={() =>
                    dispatch({ type: "set-week-start", weekStart: toDateInputValue(getMondayOfWeek(new Date())) })
                  }
                >
                  Esta semana
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Semana anterior"
                  onClick={() =>
                    dispatch({ type: "set-week-start", weekStart: shiftWeekStart(state.weekStart, -7) })
                  }
                >
                  <ChevronLeft className="size-5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Semana siguiente"
                  onClick={() =>
                    dispatch({ type: "set-week-start", weekStart: shiftWeekStart(state.weekStart, 7) })
                  }
                >
                  <ChevronRight className="size-5" />
                </Button>
                <span className="text-[15px] capitalize tabular-nums">
                  {formatWeekRange(parseDateInputValue(state.weekStart))}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
                {weekDaysFromMonday(state.weekStart).map((day, index) => {
                  const hasItems = itemDayKeys.has(toDateInputValue(day));
                  return (
                    <div
                      key={toDateInputValue(day)}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-xl py-2 text-xs",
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

            {visibleItems.length === 0 ? (
              <p className="rounded-xl bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
                No queda ningún horario para importar.
              </p>
            ) : (
              <div className="max-h-72 divide-y overflow-y-auto rounded-xl border">
                {visibleItems.map((item) => {
                  const date = new Date(item.startAt);
                  return (
                    <div key={item.index} className="flex items-center justify-between gap-3 py-2.5 pr-2 pl-4">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-sm capitalize">
                          {longDateFormatter.format(date)}{" "}
                          <span className="font-medium tabular-nums">· {timeFormatter.format(date)}</span>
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
                        className="shrink-0 rounded-full text-muted-foreground"
                        aria-label="Quitar horario"
                        onClick={() => dispatch({ type: "exclude", index: item.index })}
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </FormDialogContent>
    </Dialog>
  );
}
