"use client";

import Link from "next/link";
import { MoreHorizontal, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatDuration,
  formatPriceCents,
  type Service,
} from "./types";

type ServicesTableProps = {
  services: Service[];
  isLoading: boolean;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
};

export function ServicesTable({
  services,
  isLoading,
  onEdit,
  onDelete,
}: ServicesTableProps) {
  if (isLoading) {
    return (
      <div className="divide-y">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={`service-skeleton-${index}`}
            className="flex items-center gap-3 px-4 py-3"
          >
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56 max-w-[55vw]" />
            </div>
            <Skeleton className="ml-auto size-8" />
          </div>
        ))}
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <Empty className="min-h-72">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Sparkles />
          </EmptyMedia>
          <EmptyTitle>No hay servicios</EmptyTitle>
          <EmptyDescription>
            Crea el primer tipo de servicio para que las clientas lo elijan al
            reservar.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button type="button" render={<Link href="/dashboard/services/new" />}>
            <Plus data-icon="inline-start" />
            Crear servicio
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/30 hover:bg-muted/30">
          <TableHead className="py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Servicio
          </TableHead>
          <TableHead className="hidden py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase sm:table-cell">
            Precio
          </TableHead>
          <TableHead className="hidden py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase md:table-cell">
            Tiempo
          </TableHead>
          <TableHead className="hidden py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase lg:table-cell">
            Estado
          </TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service) => (
          <TableRow key={service.idService}>
            <TableCell className="py-3">
              <div className="flex min-w-0 items-center gap-3">
                {service.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={service.imageUrl}
                    alt=""
                    className="size-10 shrink-0 rounded-lg border object-cover"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="truncate font-medium">{service.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {service.description}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground sm:hidden">
                    {formatPriceCents(service.priceCents)} ·{" "}
                    {formatDuration(service.durationMinutes)}
                  </p>
                </div>
              </div>
            </TableCell>
            <TableCell className="hidden tabular-nums sm:table-cell">
              {formatPriceCents(service.priceCents)}
            </TableCell>
            <TableCell className="hidden text-muted-foreground md:table-cell">
              {formatDuration(service.durationMinutes)}
            </TableCell>
            <TableCell className="hidden lg:table-cell">
              <Badge variant={service.isActive ? "secondary" : "outline"}>
                {service.isActive ? "Visible" : "Oculto"}
              </Badge>
            </TableCell>
            <TableCell>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Acciones para ${service.name}`}
                    />
                  }
                >
                  <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuGroup>
                    <DropdownMenuItem onClick={() => onEdit(service)}>
                      <Pencil />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(service)}
                    >
                      <Trash2 />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
