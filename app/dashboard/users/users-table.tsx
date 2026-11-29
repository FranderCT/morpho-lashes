"use client";

import { Mail, Pencil, Trash2 } from "lucide-react";
import { RowActions, type RowAction } from "@/components/row-actions";
import { gtCell, gtHead, gtHeadRow, gtHeader, gtRow } from "@/components/google-table";
import { UserAvatar, AVATAR_TONE, getInitials } from "@/components/user-avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fullDateFormatter } from "@/lib/format-date";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { isWelcomePending, type User } from "./types";

type UsersTableProps = {
  users: User[];
  currentUserId?: string;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onSendWelcome: (user: User) => void;
};

/** Tabla de usuarios estilo Google: nombre y correo juntos, rol en texto. */
export function UsersTable({ users, currentUserId, onEdit, onDelete, onSendWelcome }: UsersTableProps) {
  return (
    <Table>
      <TableHeader className={gtHeader}>
        <TableRow className={gtHeadRow}>
          <TableHead className={gtHead}>Nombre</TableHead>
          <TableHead className={cn(gtHead, "max-md:hidden")}>Rol</TableHead>
          <TableHead className={cn(gtHead, "max-md:hidden")}>Acceso</TableHead>
          <TableHead className={cn(gtHead, "max-md:hidden")}>Creado</TableHead>
          <TableHead className={cn(gtHead, "w-12")}>
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => {
          const isCurrentUser = user.idUser === currentUserId;
          const name = user.fullName ?? user.username;
          const actions: RowAction[] = [{ label: "Editar", icon: Pencil, onClick: () => onEdit(user) }];
          const welcomePending = isWelcomePending(user);
          if (welcomePending) {
            actions.push({ label: "Enviar bienvenida", icon: Mail, onClick: () => onSendWelcome(user) });
          }
          if (!isCurrentUser) {
            actions.push({ label: "Eliminar", icon: Trash2, destructive: true, onClick: () => onDelete(user) });
          }
          return (
            <TableRow key={user.idUser} className={gtRow}>
              <TableCell className={gtCell}>
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar
                    initials={getInitials(name, user.email)}
                    src={user.avatarUrl}
                    className={cn("size-8 text-xs font-medium", AVATAR_TONE)}
                  />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <span className="truncate">{name}</span>
                      {isCurrentUser && (
                        <span className="rounded-full border px-1.5 text-[11px] font-medium text-muted-foreground">
                          tú
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground md:hidden">{roleLabels[user.role]}</p>
                    {welcomePending && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <Mail className="size-3" aria-hidden /> Bienvenida sin enviar
                      </p>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className={cn(gtCell, "max-md:hidden")}>{roleLabels[user.role]}</TableCell>
              <TableCell className={cn(gtCell, "text-muted-foreground max-md:hidden")}>
                {[user.googleId && "Google", user.hasPassword && "Contraseña"].filter(Boolean).join(" · ") ||
                  "Pendiente"}
              </TableCell>
              <TableCell className={cn(gtCell, "text-muted-foreground tabular-nums max-md:hidden")}>
                {fullDateFormatter.format(new Date(user.createdAt))}
              </TableCell>
              <TableCell className={gtCell}>
                <RowActions actions={actions} variant="kebab" />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
