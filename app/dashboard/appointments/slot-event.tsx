"use client";

import { useState } from "react";
import { Check, Mail, Phone, RotateCcw, StickyNote, Trash2, X } from "lucide-react";
import { LashIcon } from "@/components/icons/lash-icon";
import { Button } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { longDateFormatter } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import {
  STATUS_LABEL,
  STATUS_SWATCH,
  formatDuration,
  formatTimeRange,
  slotDurationMinutes,
  type PositionedSlot,
} from "./calendar-utils";
import type { AppointmentSlot } from "./types";

const BLOCK_STYLES: Record<AppointmentSlot["status"], { block: string; title: string; meta: string }> = {
  CONFIRMED: {
    block: "bg-primary text-primary-foreground hover:bg-primary/90",
    title: "text-primary-foreground",
    meta: "text-primary-foreground",
  },
  BOOKED: {
    block: "border-2 border-primary bg-background hover:bg-muted",
    title: "text-foreground",
    meta: "text-foreground",
  },
  AVAILABLE: {
    block: "border border-dashed border-muted-foreground/45 bg-background hover:bg-muted/60",
    title: "text-muted-foreground",
    meta: "text-foreground",
  },
};

type SlotEventProps = {
  item: PositionedSlot;
  /** Vista día: una sola columna ancha, todo en dos renglones. */
  wide: boolean;
  past: boolean;
  onConfirm: (slot: AppointmentSlot) => void;
  onRelease: (slot: AppointmentSlot) => void;
  onDelete: (slot: AppointmentSlot) => void;
};

/** Bloque de un horario en la grilla + popover con detalle y acciones (estilo Google Calendar). */
export function SlotEvent({ item, wide, past, onConfirm, onRelease, onDelete }: SlotEventProps) {
  const [open, setOpen] = useState(false);
  const { slot, start, end, top, height, col, cols } = item;
  const styles = BLOCK_STYLES[slot.status];
  const hasCustomer = slot.status !== "AVAILABLE";
  const title = hasCustomer ? (slot.customerName ?? "Clienta") : "Libre";
  const range = formatTimeRange(start, end);
  const compact = height < 40;

  function run(action: (slot: AppointmentSlot) => void) {
    setOpen(false);
    action(slot);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            onClick={(event) => event.stopPropagation()}
            aria-label={`${title}, ${range}, ${STATUS_LABEL[slot.status]}`}
            className={cn(
              "absolute z-10 flex flex-col overflow-hidden rounded-md px-2 text-left transition-[background-color,opacity] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              compact ? "justify-center py-0.5" : "py-1",
              styles.block,
              past && "opacity-55",
              open && "z-20 shadow-md",
            )}
            style={{
              top: top + 1,
              height: height - 3,
              left: `calc(${(col / cols) * 100}% + 2px)`,
              width: cols > 1 ? `calc(${100 / cols}% - 4px)` : wide ? "calc(100% - 12px)" : "calc(100% - 10px)",
            }}
          />
        }
      >
        {compact ? (
          <span className={cn("truncate text-xs", styles.title)}>
            <span className="font-medium">{title}</span>
            <span className={styles.meta}>, {range}</span>
          </span>
        ) : (
          <>
            <span className={cn("truncate text-xs leading-4 font-medium", styles.title)}>{title}</span>
            <span className={cn("truncate text-[11px] leading-4", styles.meta)}>
              {range}
              {wide && slot.service ? ` · ${slot.service.name}` : ""}
              {wide && slot.status === "BOOKED" ? " · Por confirmar" : ""}
            </span>
            {!wide && height >= 58 && (
              <span className={cn("truncate text-[11px] leading-4", styles.meta)}>
                {slot.status === "BOOKED" ? "Por confirmar" : slot.service?.name}
              </span>
            )}
          </>
        )}
      </PopoverTrigger>

      <PopoverContent side={wide ? "bottom" : "right"} align="start" className="w-80 p-5">
        <div className="flex items-start gap-3">
          <span aria-hidden className={cn("mt-1.5 size-3.5 shrink-0 rounded-[4px]", STATUS_SWATCH[slot.status])} />
          <div className="min-w-0 flex-1">
            <PopoverTitle className="text-lg leading-snug font-normal">{hasCustomer ? title : "Horario libre"}</PopoverTitle>
            <p className="text-sm text-muted-foreground first-letter:uppercase">
              {longDateFormatter.format(start)} · <span className="whitespace-nowrap">{range}</span>
            </p>
          </div>
          <PopoverClose
            render={
              <Button
                variant="ghost"
                size="icon"
                className="-mt-2 -mr-2 rounded-full text-muted-foreground"
                aria-label="Cerrar"
              />
            }
          >
            <X className="size-4" />
          </PopoverClose>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 text-sm">
          <p className="flex items-center gap-3 text-muted-foreground">
            <span className="flex w-3.5 justify-center">
              <span className={cn("size-2 rounded-full", slot.status === "AVAILABLE" ? "bg-muted-foreground/40" : "bg-primary", slot.status === "BOOKED" && "bg-primary/40")} />
            </span>
            {STATUS_LABEL[slot.status]}
            {slot.status === "AVAILABLE" && " · disponible para reservar"}
          </p>
          {slot.service && (
            <p className="flex items-center gap-3">
              <LashIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {slot.service.name} · {formatDuration(slotDurationMinutes(slot))}
              </span>
            </p>
          )}
          {slot.customerPhone && (
            <a
              href={`https://wa.me/${slot.customerPhone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 text-foreground hover:underline"
            >
              <Phone className="size-3.5 shrink-0" />
              <span className="truncate">{slot.customerPhone}</span>
            </a>
          )}
          {slot.customerEmail && (
            <a href={`mailto:${slot.customerEmail}`} className="flex items-center gap-3 text-foreground hover:underline">
              <Mail className="size-3.5 shrink-0" />
              <span className="truncate">{slot.customerEmail}</span>
            </a>
          )}
          {slot.notes && (
            <p className="flex items-start gap-3">
              <StickyNote aria-label="Notas" className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              <span className="max-h-32 min-w-0 overflow-y-auto break-words whitespace-pre-wrap">{slot.notes}</span>
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label="Eliminar horario"
            onClick={() => run(onDelete)}
          >
            <Trash2 className="size-4" />
          </Button>
          <div className="ml-auto flex items-center gap-1">
            {hasCustomer && (
              <Button type="button" variant="ghost" className="h-9 rounded-full px-3" onClick={() => run(onRelease)}>
                <RotateCcw className="size-4" />
                Liberar
              </Button>
            )}
            {slot.status === "BOOKED" && (
              <Button type="button" className="h-9 rounded-full px-4" onClick={() => run(onConfirm)}>
                <Check className="size-4" />
                Confirmar
              </Button>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
