"use client";

import { MoreHorizontal, Pencil, Plus, Trash2, Users } from "lucide-react";
import { UserAvatar } from "@/components/app-sidebar/nav-user";
import { getInitials } from "@/components/app-sidebar/user-avatar-utils";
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
import { fullDateFormatter } from "@/lib/format-date";
import type { User } from "./types";

type UsersTableProps = {
  users: User[];
  currentUserId?: string;
  isLoading: boolean;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onCreate: () => void;
};

export function UsersTable({
  users,
  currentUserId,
  isLoading,
  onEdit,
  onDelete,
  onCreate,
}: UsersTableProps) {
  if (isLoading) {
    return (
      <div className="divide-y">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={`user-skeleton-${index}`} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="size-9 rounded-lg" />
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48 max-w-[55vw]" />
            </div>
            <Skeleton className="ml-auto size-8" />
          </div>
        ))}
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <Empty className="min-h-72">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>No hay usuarios</EmptyTitle>
          <EmptyDescription>
            Crea el primer usuario para empezar a administrar el acceso.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button type="button" onClick={onCreate}>
            <Plus data-icon="inline-start" />
            Crear usuario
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
            Usuario
          </TableHead>
          <TableHead className="hidden py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase md:table-cell">
            Correo
          </TableHead>
          <TableHead className="hidden py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase sm:table-cell">
            Creado
          </TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => {
          const isCurrentUser = user.idUser === currentUserId;
          return (
            <TableRow key={user.idUser}>
              <TableCell className="py-3">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    initials={getInitials(user.username, user.email)}
                    className="size-9 shrink-0 border"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{user.username}</span>
                      {isCurrentUser ? <Badge variant="secondary">Tú</Badge> : null}
                    </div>
                    <span className="block max-w-[55vw] truncate text-xs text-muted-foreground md:hidden">
                      {user.email}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">
                {user.email}
              </TableCell>
              <TableCell className="hidden text-muted-foreground sm:table-cell">
                {fullDateFormatter.format(new Date(user.createdAt))}
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Acciones para ${user.username}`}
                      />
                    }
                  >
                    <MoreHorizontal />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => onEdit(user)}>
                        <Pencil />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={isCurrentUser}
                        onClick={() => onDelete(user)}
                      >
                        <Trash2 />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
