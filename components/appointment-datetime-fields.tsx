"use client";

import { OutlinedSelectField } from "@/components/outlined-fields";
import type { AppointmentDateTimeValue } from "@/lib/appointment-datetime";
import { cn } from "@/lib/utils";

const HOURS = Array.from({ length: 12 }, (_, index) => {
  const value = String(index + 1);
  return { value, label: value };
});
const MINUTES = ["00", "15", "30", "45"].map((value) => ({ value, label: value }));
const PERIODS = [
  { value: "AM", label: "a. m." },
  { value: "PM", label: "p. m." },
];
const DAY_LABELS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type AppointmentDateTimeFieldsProps = {
  weekStart: Date;
  value: AppointmentDateTimeValue;
  onChange: (value: AppointmentDateTimeValue) => void;
  disabled?: boolean;
};

/** Día de la semana (fichas tipo calendario) + hora con selects outlined. */
export function AppointmentDateTimeFields({
  weekStart,
  value,
  onChange,
  disabled = false,
}: AppointmentDateTimeFieldsProps) {
  function update(patch: Partial<AppointmentDateTimeValue>) {
    onChange({ ...value, ...patch });
  }

  const today = toDateInputValue(new Date());
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p id="slot-day-label" className="text-sm font-medium">
          Día
        </p>
        <div role="radiogroup" aria-labelledby="slot-day-label" className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day, index) => {
            const dateValue = toDateInputValue(day);
            const selected = value.date === dateValue;
            const isPast = dateValue < today;
            return (
              <button
                key={dateValue}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => update({ date: dateValue })}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs transition-colors",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/70 text-foreground hover:bg-primary/10 hover:text-primary",
                  isPast && !selected && "text-muted-foreground",
                  disabled && "pointer-events-none opacity-50",
                )}
              >
                <span className={cn("font-medium", !selected && "text-muted-foreground")}>{DAY_LABELS[index]}</span>
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-sm font-medium tabular-nums",
                    dateValue === today && !selected && "bg-primary/10 text-primary",
                  )}
                >
                  {day.getDate()}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <OutlinedSelectField
          label="Hora"
          required
          value={value.hour}
          onChange={(hour) => update({ hour })}
          options={HOURS}
          disabled={disabled}
        />
        <OutlinedSelectField
          label="Minutos"
          required
          value={value.minute}
          onChange={(minute) => update({ minute })}
          options={MINUTES}
          disabled={disabled}
        />
        <OutlinedSelectField
          label="Período"
          value={value.period}
          onChange={(period) => update({ period: period as AppointmentDateTimeValue["period"] })}
          options={PERIODS}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
