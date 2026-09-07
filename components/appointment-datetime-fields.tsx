"use client";

import { cn } from "@/lib/utils";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTES = ["00", "15", "30", "45"];
const DAY_LABELS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];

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

export type AppointmentDateTimeValue = {
  date: string;
  hour: string;
  minute: string;
  period: "AM" | "PM";
};

export const emptyDateTimeValue: AppointmentDateTimeValue = {
  date: "",
  hour: "",
  minute: "",
  period: "AM",
};

export function buildDateTime(
  value: AppointmentDateTimeValue
): Date | null {
  if (!value.date || !value.hour || !value.minute) return null;

  const [year, month, day] = value.date.split("-").map(Number);
  if (!year || !month || !day) return null;

  let hour24 = Number(value.hour) % 12;
  if (value.period === "PM") hour24 += 12;

  const date = new Date(year, month - 1, day, hour24, Number(value.minute));
  return Number.isNaN(date.getTime()) ? null : date;
}

type AppointmentDateTimeFieldsProps = {
  weekStart: Date;
  value: AppointmentDateTimeValue;
  onChange: (value: AppointmentDateTimeValue) => void;
  disabled?: boolean;
};

export function AppointmentDateTimeFields({
  weekStart,
  value,
  onChange,
  disabled = false,
}: AppointmentDateTimeFieldsProps) {
  function update(patch: Partial<AppointmentDateTimeValue>) {
    onChange({ ...value, ...patch });
  }

  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <div className="flex flex-col gap-5">
      <Field>
        <FieldLabel>Día</FieldLabel>
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day, index) => {
            const dateValue = toDateInputValue(day);
            const selected = value.date === dateValue;
            return (
              <button
                key={dateValue}
                type="button"
                disabled={disabled}
                onClick={() => update({ date: dateValue })}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-md border py-2 text-xs transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background hover:bg-muted",
                  disabled && "pointer-events-none opacity-50"
                )}
              >
                <span className="font-medium">{DAY_LABELS[index]}</span>
                <span className="tabular-nums">{day.getDate()}</span>
              </button>
            );
          })}
        </div>
      </Field>

      <Field>
        <FieldLabel>Hora</FieldLabel>
        <div className="flex h-10 items-center gap-1.5 rounded-md border border-input bg-background px-2.5">
          <Select
            value={value.hour}
            onValueChange={(hour) => hour && update({ hour })}
            disabled={disabled}
          >
            <SelectTrigger className="h-8 flex-1 border-0 bg-transparent px-1 tabular-nums shadow-none focus-visible:ring-0">
              <SelectValue placeholder="HH" />
            </SelectTrigger>
            <SelectContent>
              {HOURS.map((hour) => (
                <SelectItem key={hour} value={hour}>
                  {hour}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground">:</span>
          <Select
            value={value.minute}
            onValueChange={(minute) => minute && update({ minute })}
            disabled={disabled}
          >
            <SelectTrigger className="h-8 flex-1 border-0 bg-transparent px-1 tabular-nums shadow-none focus-visible:ring-0">
              <SelectValue placeholder="MM" />
            </SelectTrigger>
            <SelectContent>
              {MINUTES.map((minute) => (
                <SelectItem key={minute} value={minute}>
                  {minute}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={value.period}
            onValueChange={(period) => period && update({ period })}
            disabled={disabled}
          >
            <SelectTrigger className="h-8 flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AM">AM</SelectItem>
              <SelectItem value="PM">PM</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Field>
    </div>
  );
}
