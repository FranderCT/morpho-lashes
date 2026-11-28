"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { LashIcon } from "@/components/icons/lash-icon";
import { formatDuration, formatPriceCents } from "@/lib/format-service";
import { fetchActiveServices, serviceQuery } from "./shared";

/** Servicio elegido con «Agendar este servicio» (`?servicio=`). Null si no hay o ya no está publicado. */
export function useSelectedService() {
  const idService = useSearchParams().get("servicio");
  const { data, isLoading } = useQuery({
    queryKey: ["public-services"],
    queryFn: fetchActiveServices,
    enabled: !!idService,
  });
  const service = data?.find((item) => item.idService === idService) ?? null;
  return { service, query: serviceQuery(service ? idService : null), isLoading };
}

type SelectedServiceProps = {
  service: NonNullable<ReturnType<typeof useSelectedService>["service"]>;
  /** A dónde ir al quitarlo: la misma página sin el servicio. */
  removeHref: string;
};

export function SelectedService({ service, removeHref }: SelectedServiceProps) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border px-5 py-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border">
        <LashIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{service.name}</p>
        <p className="text-sm text-muted-foreground">
          {formatDuration(service.durationMinutes)} · {formatPriceCents(service.priceCents)}
        </p>
      </div>
      <Link href={removeHref} replace scroll={false} className="shrink-0 text-sm font-medium hover:underline">
        Quitar
      </Link>
    </div>
  );
}
