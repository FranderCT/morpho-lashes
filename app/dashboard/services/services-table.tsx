"use client";

import { Pencil, Trash2 } from "lucide-react";
import { LashIcon } from "@/components/icons/lash-icon";
import { RowActions } from "@/components/row-actions";
import { StatusDot } from "@/components/status-dot";
import { gtCell, gtHead, gtHeadRow, gtHeader, gtRow } from "@/components/google-table";
import { Fragment } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { groupServicesByCategory } from "@/lib/format-service";
import { AVATAR_TONE } from "@/components/user-avatar";
import { cn } from "@/lib/utils";
import { formatDuration, formatPriceCents, type Service } from "./types";

type ServicesTableProps = {
  services: Service[];
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
};

/** Tabla de servicios estilo Google, agrupada por categoría: miniatura o ícono, precio, tiempo y estado. */
export function ServicesTable({ services, onEdit, onDelete }: ServicesTableProps) {
  return (
    <Table>
      <TableHeader className={gtHeader}>
        <TableRow className={gtHeadRow}>
          <TableHead className={gtHead}>Servicio</TableHead>
          <TableHead className={cn(gtHead, "max-md:hidden")}>Precio</TableHead>
          <TableHead className={cn(gtHead, "max-md:hidden")}>Tiempo</TableHead>
          <TableHead className={cn(gtHead, "max-md:hidden")}>Estado</TableHead>
          <TableHead className={cn(gtHead, "w-12")}>
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groupServicesByCategory(services).map((group) => (
          <Fragment key={group.category}>
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="px-4 pt-5 pb-2 sm:px-6">
                <span className="text-[13px] font-medium text-foreground">{group.category}</span>
                <span className="ml-2 text-xs text-muted-foreground">{group.services.length}</span>
              </TableCell>
            </TableRow>
            {group.services.map((service) => (
              <TableRow key={service.idService} className={gtRow}>
                <TableCell className={cn(gtCell, "whitespace-normal")}>
                  <div className="flex min-w-0 items-center gap-3">
                    {service.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={service.imageUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-full",
                          AVATAR_TONE,
                        )}
                      >
                        <LashIcon className="size-5" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{service.name}</p>
                      <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">{service.description}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground md:hidden">
                        {formatPriceCents(service.priceCents)} · {formatDuration(service.durationMinutes)}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className={cn(gtCell, "tabular-nums max-md:hidden")}>
                  {formatPriceCents(service.priceCents)}
                </TableCell>
                <TableCell className={cn(gtCell, "text-muted-foreground max-md:hidden")}>
                  {formatDuration(service.durationMinutes)}
                </TableCell>
                <TableCell className={cn(gtCell, "max-md:hidden")}>
                  <StatusDot active={service.isActive} activeLabel="Visible" inactiveLabel="Oculto" />
                </TableCell>
                <TableCell className={gtCell}>
                  <RowActions
                    variant="kebab"
                    actions={[
                      { label: "Editar", icon: Pencil, onClick: () => onEdit(service) },
                      { label: "Eliminar", icon: Trash2, destructive: true, onClick: () => onDelete(service) },
                    ]}
                  />
                </TableCell>
              </TableRow>
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}
