"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Plus } from "lucide-react";
import { DashboardBreadcrumb } from "@/components/dashboard-breadcrumb";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";
import { DeleteUserDialog } from "./delete-user-dialog";
import { readUserResponse, type User, type UserFormValues } from "./types";
import { UserFormDialog } from "./user-form-dialog";
import { UsersTable } from "./users-table";

async function fetchUsers(): Promise<User[]> {
  const response = await fetch("/api/users");
  const data = await readUserResponse<{ users: User[] }>(
    response,
    "No se pudieron cargar los usuarios."
  );
  return data.users;
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { data: sessionUser } = useSession();
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const {
    data: users = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });

  const saveMutation = useMutation({
    mutationFn: async ({
      user,
      values,
    }: {
      user: User | null;
      values: UserFormValues;
    }) => {
      const payload = {
        username: values.username,
        email: values.email,
        ...(!user || values.password ? { password: values.password } : {}),
      };
      const response = await fetch(user ? `/api/users/${user.idUser}` : "/api/users", {
        method: user ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      return readUserResponse<{ user: User }>(
        response,
        user ? "No se pudo actualizar el usuario." : "No se pudo crear el usuario."
      );
    },
    onSuccess: (_, variables) => {
      handleFormOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      if (variables.user?.idUser === sessionUser?.idUser) {
        void queryClient.invalidateQueries({ queryKey: ["session"] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (user: User) => {
      const response = await fetch(`/api/users/${user.idUser}`, {
        method: "DELETE",
      });
      return readUserResponse<{ ok: true }>(
        response,
        "No se pudo eliminar el usuario."
      );
    },
    onSuccess: () => {
      setUserToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });

  function openCreateDialog() {
    saveMutation.reset();
    setEditingUser(null);
    setFormKey((current) => current + 1);
    setFormOpen(true);
  }

  function openEditDialog(user: User) {
    saveMutation.reset();
    setEditingUser(user);
    setFormKey((current) => current + 1);
    setFormOpen(true);
  }

  function handleFormOpenChange(open: boolean) {
    setFormOpen(open);
    if (!open) {
      setEditingUser(null);
      saveMutation.reset();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <DashboardBreadcrumb page="Usuarios" />

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Usuarios</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isLoading
              ? "Cargando usuarios…"
              : `${users.length} usuario${users.length === 1 ? "" : "s"} activo${users.length === 1 ? "" : "s"}`}
          </p>
        </div>

        <Button type="button" onClick={openCreateDialog}>
          <Plus data-icon="inline-start" />
          Nuevo usuario
        </Button>
      </div>

      {isError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>No se pudieron cargar los usuarios</AlertTitle>
          <AlertDescription>
            <p>Comprueba tu conexión y vuelve a intentarlo.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <UsersTable
            users={users}
            currentUserId={sessionUser?.idUser}
            isLoading={isLoading}
            onEdit={openEditDialog}
            onDelete={(user) => {
              deleteMutation.reset();
              setUserToDelete(user);
            }}
            onCreate={openCreateDialog}
          />
        </div>
      )}

      <UserFormDialog
        key={formKey}
        open={formOpen}
        editingUser={editingUser}
        isPending={saveMutation.isPending}
        errorMessage={saveMutation.error?.message}
        onOpenChange={handleFormOpenChange}
        onSubmit={(values) =>
          saveMutation.mutate({ user: editingUser, values })
        }
      />

      <DeleteUserDialog
        user={userToDelete}
        isPending={deleteMutation.isPending}
        errorMessage={deleteMutation.error?.message}
        onClose={() => {
          setUserToDelete(null);
          deleteMutation.reset();
        }}
        onConfirm={(user) => deleteMutation.mutate(user)}
      />
    </div>
  );
}
