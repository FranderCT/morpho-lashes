"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Home,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AppointmentDateTimeFields,
  buildDateTime,
  emptyDateTimeValue,
  type AppointmentDateTimeValue,
} from "@/components/appointment-datetime-fields";
import { ImportScheduleDialog } from "@/components/import-schedule-dialog";
import { getMondayOfWeek } from "@/lib/schedule-week";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type AppointmentSlot = {
  idSlot: string;
  startAt: string;
  status: "AVAILABLE" | "BOOKED";
  customerName: string | null;
  customerPhone: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("es", {
  weekday: "long",
  day: "numeric",
  month: "short",
});

const timeFormatter = new Intl.DateTimeFormat("es", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const weekRangeFormatter = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
});

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatWeekRange(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  return `${weekRangeFormatter.format(weekStart)} – ${weekRangeFormatter.format(weekEnd)}`;
}

async function fetchSlots(): Promise<AppointmentSlot[]> {
  const response = await fetch("/api/appointments");
  if (!response.ok) throw new Error("No se pudieron cargar las citas.");
  const data = await response.json();
  return data.slots;
}

export default function AppointmentsPage() {
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));
  const [createOpen, setCreateOpen] = useState(false);
  const [dateTime, setDateTime] = useState<AppointmentDateTimeValue>(
    emptyDateTimeValue
  );
  const [slotToDelete, setSlotToDelete] = useState<AppointmentSlot | null>(
    null
  );

  const { data: slots, isLoading } = useQuery({
    queryKey: ["appointment-slots"],
    queryFn: fetchSlots,
  });

  const weekEnd = addDays(weekStart, 7);
  const weekSlots = useMemo(
    () =>
      (slots ?? []).filter((slot) => {
        const t = new Date(slot.startAt).getTime();
        return t >= weekStart.getTime() && t < weekEnd.getTime();
      }),
    [slots, weekStart, weekEnd]
  );

  function handleCreateOpenChange(nextOpen: boolean) {
    setCreateOpen(nextOpen);
    if (!nextOpen) setDateTime(emptyDateTimeValue);
  }

  const createMutation = useMutation({
    mutationFn: async (value: Date) => {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAt: value.toISOString() }),
      });
      if (!response.ok) throw new Error("No se pudo crear la cita.");
    },
    onSuccess: () => {
      setDateTime(emptyDateTimeValue);
      setCreateOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (idSlot: string) => {
      const response = await fetch(`/api/appointments/${idSlot}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("No se pudo eliminar la cita.");
    },
    onSuccess: () => {
      setSlotToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = buildDateTime(dateTime);
    if (!date) return;
    createMutation.mutate(date);
  }

  const columnHelper = createColumnHelper<AppointmentSlot>();

  const columns = useMemo(
    () => [
      columnHelper.accessor("startAt", {
        header: "Horario",
        cell: (info) => {
          const date = new Date(info.getValue());
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium capitalize">
                {dateFormatter.format(date)}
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
          if (!name) return <span className="text-sm text-muted-foreground">—</span>;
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
                render={<Button variant="ghost" size="icon" className="size-8" />}
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setSlotToDelete(slot)}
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
    [columnHelper]
  );

  const table = useReactTable({
    data: weekSlots,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              render={<Link href="/dashboard" className="flex items-center gap-1.5" />}
            >
              <Home className="size-3.5" />
              Inicio
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Citas</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Citas</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {weekSlots.length
              ? `${weekSlots.length} horario(s) esta semana`
              : "No hay horarios cargados esta semana"}
          </p>
        </div>

        <div className="flex gap-2">
          <ImportScheduleDialog />
          <Dialog open={createOpen} onOpenChange={handleCreateOpenChange}>
            <DialogTrigger render={<Button />}>
              <Plus className="size-4" />
              Nuevo horario
            </DialogTrigger>
            <DialogContent className="gap-6 p-6 sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Nuevo horario disponible</DialogTitle>
                <DialogDescription>
                  Se mostrará de inmediato en la página pública de agendamiento.
                </DialogDescription>
              </DialogHeader>

              <form
                id="create-slot-form"
                onSubmit={handleCreate}
                className="flex flex-col gap-4"
              >
                <AppointmentDateTimeFields
                  weekStart={weekStart}
                  value={dateTime}
                  onChange={setDateTime}
                  disabled={createMutation.isPending}
                />
              </form>
  
              <DialogFooter>
                <DialogClose render={<Button type="button" variant="outline" />}>
                  Cancelar
                </DialogClose>
                <Button
                  type="submit"
                  form="create-slot-form"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? (
                    <Spinner data-icon="inline-start" />
                  ) : null}
                  Agregar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setWeekStart((current) => addDays(current, -7))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
          >
            Hoy
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setWeekStart((current) => addDays(current, 7))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <span className="text-sm font-medium capitalize">
          Semana del {formatWeekRange(weekStart)}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        {isLoading ? (
          <div className="divide-y">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4 px-4 py-3">
                <div className="flex flex-col gap-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="ml-auto h-5 w-16" />
                <Skeleton className="hidden h-4 w-28 sm:block" />
              </div>
            ))}
          </div>
        ) : weekSlots.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <CalendarDays className="size-7 text-muted-foreground/30" />
            </div>
            <p className="text-sm font-medium">No hay horarios en esta semana</p>
            <p className="text-xs text-muted-foreground">
              Usa &ldquo;Nuevo horario&rdquo; o navega a otra semana
            </p>
          </div>
        ) : (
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
        )}
      </div>

      <Dialog
        open={!!slotToDelete}
        onOpenChange={(open) => !open && setSlotToDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar horario</DialogTitle>
            <DialogDescription>
              {slotToDelete && (
                <>
                  Vas a eliminar el horario del{" "}
                  {dateFormatter.format(new Date(slotToDelete.startAt))} a las{" "}
                  {timeFormatter.format(new Date(slotToDelete.startAt))}.
                  {slotToDelete.status === "BOOKED" &&
                    " Esta cita ya está reservada por una clienta."}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              render={<Button type="button" variant="outline" onClick={() => setSlotToDelete(null)} />}
            >
              Cancelar
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => slotToDelete && deleteMutation.mutate(slotToDelete.idSlot)}
            >
              {deleteMutation.isPending ? <Spinner data-icon="inline-start" /> : null}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
