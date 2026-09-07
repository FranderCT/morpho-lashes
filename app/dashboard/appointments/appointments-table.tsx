"use client";

import { useMemo } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { CalendarDays, MoreHorizontal, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { longDateFormatter, timeFormatter } from "@/lib/format-date";
import type { AppointmentSlot } from "./types";

const columnHelper = createColumnHelper<AppointmentSlot>();

type AppointmentsTableProps = {
  slots: AppointmentSlot[];
  isLoading: boolean;
  onDelete: (slot: AppointmentSlot) => void;
};

export function AppointmentsTable({
  slots,
  isLoading,
  onDelete,
}: AppointmentsTableProps) {
  const columns = useMemo(
    () => [
      columnHelper.accessor("startAt", {
        header: "Horario",
        cell: (info) => {
          const date = new Date(info.getValue());
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium capitalize">
                {longDateFormatter.format(date)}
              </span>
              <span className="text-xs text-muted-foreground">
                {timeFormatter.format(date)}
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("status", {
        header: "Estado",
        cell: (info) => (
          <Badge variant={info.getValue() === "BOOKED" ? "default" : "secondary"}>
            {info.getValue() === "BOOKED" ? "Reservada" : "Libre"}
          </Badge>
        ),
      }),
      columnHelper.accessor("customerName", {
        header: "Clienta",
        cell: (info) => {
          const name = info.getValue();
          const phone = info.row.original.customerPhone;
          if (!name) {
            return <span className="text-sm text-muted-foreground">—</span>;
          }
          return (
            <div className="flex flex-col text-sm">
              <span className="font-medium">{name}</span>
              <span className="text-muted-foreground">{phone}</span>
            </div>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "",
        cell: (info) => {
          const slot = info.row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label="Acciones del horario"
                  />
                }
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDelete(slot)}
                  >
                    <Trash2 className="size-4" />
                    Eliminar
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      }),
    ],
    [onDelete]
  );

  const table = useReactTable({
    data: slots,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) {
    return (
      <div className="divide-y">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={`skeleton-${index}`} className="flex items-center gap-4 px-4 py-3">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="ml-auto h-5 w-16" />
            <Skeleton className="hidden h-4 w-28 sm:block" />
          </div>
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted">
          <CalendarDays className="size-7 text-muted-foreground/30" />
        </div>
        <p className="text-sm font-medium">No hay horarios en esta semana</p>
        <p className="text-xs text-muted-foreground">
          Usa &ldquo;Nuevo horario&rdquo; o navega a otra semana
        </p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/30 hover:bg-muted/30">
          {table.getHeaderGroups().map((headerGroup) =>
            headerGroup.headers.map((header) => (
              <TableHead
                key={header.id}
                className="py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
              >
                {header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id} className="transition-colors hover:bg-muted/30">
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id} className="py-3">
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
