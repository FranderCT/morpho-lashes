import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Buscador de listados. `soft`: sin borde, fondo gris y redondo (listas planas como Miembros).
 * `className` va al contenedor (p. ej. para limitar el ancho).
 */
export function SearchInput({
  value,
  onChange,
  placeholder,
  variant = "default",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  variant?: "default" | "soft";
  className?: string;
}) {
  const soft = variant === "soft";
  return (
    <div className={cn("relative flex-1", className)}>
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground",
          soft ? "left-4" : "left-3",
        )}
      />
      <Input
        className={
          soft
            ? "h-11 rounded-full border-transparent bg-muted/70 pl-11 shadow-none focus-visible:border-transparent focus-visible:bg-background"
            : "pl-9"
        }
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
