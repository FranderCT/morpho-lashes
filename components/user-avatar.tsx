import { cn } from "@/lib/utils";

/** Círculo de avatar o icono: café de la marca con contenido blanco. */
export const AVATAR_TONE = "bg-primary text-primary-foreground";

/** "Jimena Victor" → "JV"; "franderct" → "FR"; sin nombre usa el correo. */
export function getInitials(name?: string | null, email?: string | null) {
  const words = (name?.trim() || email?.split("@")[0] || "?").split(/\s+/);
  const initials = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return initials.toUpperCase();
}

/** Avatar circular: foto (p. ej. de Google) o iniciales blancas sobre café. */
export function UserAvatar({
  initials,
  src,
  className,
}: {
  initials: string;
  src?: string | null;
  className?: string;
}) {
  if (src) {
    return (
      // Foto de Google: dominio externo, sin optimizador de Next.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        className={cn("size-8 shrink-0 rounded-full object-cover", className)}
      />
    );
  }
  return (
    <div
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground",
        className,
      )}
    >
      {initials}
    </div>
  );
}
