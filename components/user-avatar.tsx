import { cn } from "@/lib/utils";

/** Colores de avatar: uno fijo por id, para distinguir filas de un vistazo. */
const AVATAR_TONES = [
  "bg-primary/10 text-primary",
  "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  "bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
];

export function avatarTone(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return AVATAR_TONES[Math.abs(h) % AVATAR_TONES.length];
}

/** "Jimena Victor" → "JV"; "franderct" → "FR"; sin nombre usa el correo. */
export function getInitials(name?: string | null, email?: string | null) {
  const words = (name?.trim() || email?.split("@")[0] || "?").split(/\s+/);
  const initials = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return initials.toUpperCase();
}

/** Avatar circular: foto (p. ej. de Google) o iniciales sobre primary/10. */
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
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary",
        className,
      )}
    >
      {initials}
    </div>
  );
}
