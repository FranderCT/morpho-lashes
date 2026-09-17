"use client";

import PhoneInputBase, {
  type Country,
  type Value,
} from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { cn } from "cn";

type PhoneInputProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  defaultCountry?: Country;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
};

export function PhoneInput({
  id,
  value,
  onChange,
  defaultCountry = "MX",
  disabled,
  required,
  className,
  "aria-invalid": ariaInvalid,
}: PhoneInputProps) {
  return (
    <PhoneInputBase
      id={id}
      international
      defaultCountry={defaultCountry}
      value={(value || undefined) as Value | undefined}
      onChange={(next) => onChange(next ?? "")}
      disabled={disabled}
      numberInputProps={{
        required,
        "aria-invalid": ariaInvalid || undefined,
      }}
      className={cn(
        "PhoneInput flex h-8 w-full items-center gap-1.5 rounded-lg border border-input bg-transparent px-2.5 text-base transition-colors outline-none focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
        ariaInvalid &&
          "border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40",
        className
      )}
    />
  );
}
