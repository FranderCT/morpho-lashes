import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { formatDuration, formatPriceCents, groupServicesByCategory } from "@/lib/format-service";
import { cn } from "@/lib/utils";

export type ServiceCardData = {
  idService: string;
  name: string;
  description: string;
  category: string;
  durationMinutes: number;
  priceCents: number;
  photo: string;
  /** Los recortes provisionales son decorativos: no muestran el servicio. */
  hasOwnPhoto: boolean;
};

/** Recortes provisionales para los servicios que aún no tienen foto subida desde el panel. */
const PLACEHOLDER_PHOTOS = [1, 2, 3, 4, 5].map((n) => `/servicios-provisional/pestanas-${n}.jpg`);

/** Servicios ordenados por categoría y listos para mostrar; cada uno con la misma foto en todas las páginas. */
export function toServiceCards(
  services: Array<Omit<ServiceCardData, "photo" | "hasOwnPhoto"> & { imageUrl: string | null }>,
): ServiceCardData[] {
  return groupServicesByCategory(services)
    .flatMap((group) => group.services)
    .map(({ imageUrl, ...service }, index) => ({
      ...service,
      photo: imageUrl ?? PLACEHOLDER_PHOTOS[index % PLACEHOLDER_PHOTOS.length],
      hasOwnPhoto: Boolean(imageUrl),
    }));
}

/** Foto, nombre, descripción, duración, precio y botón para agendar un servicio. Va dentro de un `<li>` en columna. */
export function ServiceCard({
  service,
  eager = false,
}: {
  service: ServiceCardData;
  eager?: boolean;
}) {
  return (
    <>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border">
        <Image
          src={service.photo}
          alt={service.hasOwnPhoto ? service.name : ""}
          fill
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          loading={eager ? "eager" : "lazy"}
          className="object-cover"
        />
      </div>
      <h3 className="mt-4 text-2xl font-semibold">{service.name}</h3>
      <p className="mt-1 text-base leading-snug">{service.description}</p>
      <div className="mt-auto flex items-baseline justify-between gap-4 pt-4">
        <span>{formatDuration(service.durationMinutes)}</span>
        <span className="text-2xl font-semibold">{formatPriceCents(service.priceCents)}</span>
      </div>
      <Link
        href={`/agendar?servicio=${service.idService}`}
        aria-label={`Agendar este servicio: ${service.name}`}
        className={cn(buttonVariants(), "mt-3 h-10 self-start rounded-full px-5 text-sm")}
      >
        Agendar este servicio
      </Link>
    </>
  );
}
