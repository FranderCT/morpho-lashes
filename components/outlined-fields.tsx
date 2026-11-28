"use client";

import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import PhoneInput, { type Country } from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import phoneLabels from "react-phone-number-input/locale/es.json";
import "react-phone-number-input/style.css";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/*
 * Campos estilo Google (Material 3 «outlined», igual que planillas-cr `design/users/usuario-form.ai`):
 * borde de 56 px con la etiqueta adentro que flota sobre el borde al escribir o enfocar,
 * azul al enfocar y rojo con error. Controlados con `value`/`onChange` (sin TanStack Form).
 * El fondo de la etiqueta flotante es `bg-card`: úsalos sobre tarjetas.
 */

const INPUT_CLASS =
  "peer h-14 w-full rounded-lg border border-foreground/45 bg-transparent px-4 text-base text-foreground outline-none transition-colors " +
  "hover:border-foreground focus:border-2 focus:border-primary focus:px-[15px] " +
  "aria-invalid:border-2 aria-invalid:border-destructive aria-invalid:px-[15px] " +
  "disabled:cursor-not-allowed disabled:border-foreground/20 disabled:text-muted-foreground";

const LABEL_CLASS =
  "pointer-events-none absolute top-0 left-3 -translate-y-1/2 bg-card px-1 text-xs text-muted-foreground transition-all " +
  "peer-placeholder-shown:top-1/2 peer-placeholder-shown:text-base " +
  // Con autocompletado del navegador la etiqueta también sube, para no tapar el valor.
  "peer-autofill:top-0 peer-autofill:text-xs " +
  "peer-focus:top-0 peer-focus:text-xs peer-focus:text-foreground peer-aria-invalid:text-foreground";

type BaseProps = {
  label: string;
  required?: boolean;
  /** Ayuda bajo el campo (se reemplaza por el error cuando lo hay). */
  description?: string;
  error?: string | null;
};

function FloatingLabel({ htmlFor, label, required }: { htmlFor: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={LABEL_CLASS}>
      {label}
      {required && <span aria-hidden> *</span>}
    </label>
  );
}

function Help({ description, error }: { description?: string; error?: string | null }) {
  if (error) return <p className="px-4 text-xs text-foreground">{error}</p>;
  if (description) return <p className="px-4 text-xs text-muted-foreground">{description}</p>;
  return null;
}

export function OutlinedTextField({
  label,
  required,
  description,
  error,
  value,
  onChange,
  format,
  parse,
  start,
  ...inputProps
}: BaseProps & {
  value: string;
  onChange: (value: string) => void;
  /** Cómo se muestra el valor; `parse` lo devuelve limpio. */
  format?: (value: string) => string;
  parse?: (text: string) => string;
  /** Prefijo dentro del campo (p. ej. «₡»), visible solo con valor o foco. */
  start?: string;
} & Omit<React.ComponentProps<"input">, "value" | "onChange" | "placeholder" | "className" | "required">) {
  const autoId = useId();
  const id = inputProps.id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <input
          {...inputProps}
          id={id}
          placeholder=" "
          required={required}
          value={format ? format(value) : value}
          onChange={(e) => onChange(parse ? parse(e.target.value) : e.target.value)}
          aria-invalid={!!error || inputProps["aria-invalid"]}
          className={cn(INPUT_CLASS, start && "pl-9 focus:pl-9 aria-invalid:pl-9")}
        />
        <FloatingLabel htmlFor={id} label={label} required={required} />
        {start && (
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base text-muted-foreground opacity-0 peer-focus:opacity-100 peer-[:not(:placeholder-shown)]:opacity-100">
            {start}
          </span>
        )}
      </div>
      <Help description={description} error={error} />
    </div>
  );
}

export function OutlinedTextareaField({
  label,
  required,
  description,
  error,
  value,
  onChange,
  ...props
}: BaseProps & {
  value: string;
  onChange: (value: string) => void;
} & Omit<React.ComponentProps<"textarea">, "value" | "onChange" | "placeholder" | "className" | "required">) {
  const autoId = useId();
  const id = props.id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <textarea
          {...props}
          id={id}
          placeholder=" "
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error || undefined}
          className={cn(INPUT_CLASS, "h-auto min-h-28 resize-y py-4 focus:py-[15px]")}
        />
        <label
          htmlFor={id}
          className={cn(LABEL_CLASS, "peer-placeholder-shown:top-7")}
        >
          {label}
          {required && <span aria-hidden> *</span>}
        </label>
      </div>
      <Help description={description} error={error} />
    </div>
  );
}

export function OutlinedPasswordField({
  label,
  required,
  description,
  error,
  value,
  onChange,
  autoComplete = "new-password",
  ...props
}: BaseProps & {
  value: string;
  onChange: (value: string) => void;
} & Omit<React.ComponentProps<"input">, "value" | "onChange" | "placeholder" | "className" | "required" | "type">) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <input
          {...props}
          id={id}
          type={show ? "text" : "password"}
          placeholder=" "
          required={required}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error || props["aria-invalid"]}
          className={cn(INPUT_CLASS, "pr-12 focus:pr-12 aria-invalid:pr-12")}
        />
        <FloatingLabel htmlFor={id} label={label} required={required} />
        <button
          type="button"
          aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setShow((v) => !v)}
          className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      <Help description={description} error={error} />
    </div>
  );
}

export type RadioOption = { value: string; label: string; description?: string };

/** Radios M3 en lista, cada uno con título y una línea de ayuda. */
export function RadioListField({
  name,
  value,
  onChange,
  options,
  labelledBy,
  disabled,
  inline,
}: {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  labelledBy?: string;
  disabled?: boolean;
  /** En fila (pocas opciones cortas, sin descripción). */
  inline?: boolean;
}) {
  const id = useId();
  return (
    <RadioGroup
      aria-labelledby={labelledBy}
      name={name}
      value={value}
      disabled={disabled}
      onValueChange={(v) => onChange(String(v ?? ""))}
      className={inline ? "flex flex-row flex-wrap gap-x-10 gap-y-3" : "gap-5"}
    >
      {options.map((o) => (
        <label key={o.value} htmlFor={`${id}-${o.value}`} className="flex cursor-pointer items-start gap-4">
          <RadioGroupItem
            id={`${id}-${o.value}`}
            value={o.value}
            aria-describedby={o.description ? `${id}-${o.value}-d` : undefined}
            className={cn(
              "mt-0.5 size-5 border-2 border-muted-foreground data-checked:border-primary data-checked:bg-transparent",
              "[&_[data-slot=radio-group-indicator]>span]:size-2.5 [&_[data-slot=radio-group-indicator]>span]:bg-primary",
            )}
          />
          <span className="flex flex-col gap-1">
            <span className="text-[15px] leading-5 text-foreground">{o.label}</span>
            {o.description && (
              <span id={`${id}-${o.value}-d`} aria-hidden className="text-[13px] text-muted-foreground">
                {o.description}
              </span>
            )}
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}

/** Tarjeta de formulario: un `<form>` con borde que contiene secciones y el pie de acciones. */
export function FormCard({
  onSubmit,
  children,
}: {
  onSubmit: () => void;
  children: React.ReactNode;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="overflow-hidden rounded-xl border bg-card"
    >
      {children}
    </form>
  );
}

/** Sección: título a la izquierda (arriba en móvil) y campos a la derecha. */
export function FormSection({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-5 border-t px-5 py-6 first:border-t-0 sm:px-8 md:grid-cols-[16.5rem_minmax(0,1fr)] md:gap-0"
    >
      <div className="flex flex-col gap-1 md:pt-4 md:pr-6">
        <h2 id={id} className="text-base font-medium">
          {title}
        </h2>
        {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
      </div>
      <div className="flex flex-col gap-6">{children}</div>
    </section>
  );
}

/** Aviso inline para errores generales del formulario. */
export function FormAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-destructive px-4 py-3 text-sm font-medium text-foreground"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{message}</p>
    </div>
  );
}

/** Pie de la tarjeta: error (si hay), «Cancelar» de texto y la acción principal llena, a la derecha. */
export function FormCardActions({
  isSubmitting,
  label,
  pendingLabel,
  onCancel,
  error,
}: {
  isSubmitting: boolean;
  label: string;
  pendingLabel: string;
  onCancel: () => void;
  error?: string | null;
}) {
  return (
    <div className="flex flex-col gap-3 border-t px-5 py-4 sm:px-6">
      {error && <FormAlert message={error} />}
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          className="h-10 rounded-full px-4 text-sm text-foreground hover:bg-muted hover:text-foreground"
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting} className="h-10 rounded-full px-6 text-sm">
          {isSubmitting && <Spinner data-icon="inline-start" />}
          {isSubmitting ? pendingLabel : label}
        </Button>
      </div>
    </div>
  );
}

/** Teléfono con bandera en un campo con borde; valor en E.164. La etiqueta queda siempre arriba. */
export function OutlinedPhoneField({
  label,
  required,
  description,
  error,
  value,
  onChange,
  defaultCountry = "CR",
  disabled,
}: BaseProps & {
  value: string;
  onChange: (value: string) => void;
  defaultCountry?: Country;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div
        data-invalid={!!error || undefined}
        className={cn(
          "group relative flex h-14 items-center rounded-lg border border-foreground/45 px-4 transition-colors hover:border-foreground",
          "focus-within:border-2 focus-within:border-primary focus-within:px-[15px]",
          "data-invalid:border-2 data-invalid:border-destructive data-invalid:px-[15px]",
        )}
      >
        <PhoneInput
          className="h-full flex-1"
          defaultCountry={defaultCountry}
          countryOptionsOrder={[defaultCountry, "|", "..."]}
          labels={phoneLabels}
          flags={flags}
          disabled={disabled}
          numberInputProps={{
            id,
            required,
            "aria-invalid": !!error || undefined,
            className: "h-full min-w-0 flex-1 bg-transparent pl-2 text-base text-foreground outline-none",
          }}
          autoComplete="tel"
          value={value || undefined}
          onChange={(v) => onChange(v ?? "")}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute top-0 left-3 z-10 -translate-y-1/2 bg-card px-1 text-xs text-muted-foreground transition-all group-focus-within:text-foreground group-data-invalid:text-foreground"
        >
          {label}
          {required && <span aria-hidden> *</span>}
        </label>
      </div>
      <Help description={description} error={error} />
    </div>
  );
}

export type SelectOption = { value: string; label: string };

/** Select con borde: vacío, la etiqueta va adentro; con valor o abierto, flota sobre el borde. */
export function OutlinedSelectField({
  label,
  required,
  description,
  error,
  value,
  onChange,
  options,
  disabled,
}: BaseProps & {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <Select items={options} value={value} onValueChange={(v) => onChange(String(v ?? ""))} disabled={disabled}>
          <SelectTrigger
            id={id}
            aria-invalid={!!error || undefined}
            className={cn(
              "peer h-14 w-full rounded-lg border-foreground/45 bg-transparent px-4 text-base text-foreground shadow-none hover:border-foreground data-[size=default]:h-14",
              "focus-visible:border-2 focus-visible:border-primary focus-visible:px-[15px] focus-visible:ring-0 data-popup-open:border-2 data-popup-open:border-primary data-popup-open:px-[15px]",
              "aria-invalid:border-2 aria-invalid:border-destructive aria-invalid:px-[15px] aria-invalid:ring-0 dark:bg-transparent",
            )}
          >
            <SelectValue className="flex-1 text-left tabular-nums">{value ? undefined : <span />}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label
          htmlFor={id}
          className={cn(
            "pointer-events-none absolute top-0 left-3 z-10 -translate-y-1/2 bg-popover px-1 text-xs text-muted-foreground transition-all",
            !value && "top-1/2 text-base peer-data-popup-open:top-0 peer-data-popup-open:text-xs",
            "peer-data-popup-open:text-foreground peer-focus-visible:text-foreground peer-aria-invalid:text-foreground",
          )}
        >
          {label}
          {required && <span aria-hidden> *</span>}
        </label>
      </div>
      <Help description={description} error={error} />
    </div>
  );
}
