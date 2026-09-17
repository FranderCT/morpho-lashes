"use client";

import { cn } from "cn";
import { Input } from "@/components/ui/input";

type CurrencyInputProps = {
  id?: string;
  name?: string;
  /** Monto en colones, como dígitos ("45000"). Vacío = sin valor. */
  value: string;
  onChange: (colones: string) => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
};

function formatColones(digits: string) {
  if (!digits) return "";
  return new Intl.NumberFormat("es-CR").format(Number(digits));
}

export function CurrencyInput({
  id,
  name,
  value,
  onChange,
  disabled,
  required,
  className,
  "aria-invalid": ariaInvalid,
}: CurrencyInputProps) {
  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    onChange(digits);
  }

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-muted-foreground">
        ₡
      </span>
      <Input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        required={required}
        disabled={disabled}
        aria-invalid={ariaInvalid}
        value={formatColones(value)}
        onChange={handleChange}
        className={cn("pl-6", className)}
      />
    </div>
  );
}
