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
