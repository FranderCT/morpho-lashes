"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, Plus, UserX } from "lucide-react";
import { ListCard } from "@/components/list-card";
import { PageHeader } from "@/components/page-header";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { useSession } from "@/hooks/useSession";
import { cn } from "@/lib/utils";
import { DeleteUserDialog } from "./delete-user-dialog";
import { fetchUsers, isWelcomePending, readUserResponse, type User } from "./types";
import { UsersTable } from "./users-table";
import { WelcomeEmailDialog, type WelcomeTarget } from "./welcome-email-dialog";

/** Usuarios (solo SUPER_ADMIN). Lista estilo Google: buscador redondo y tabla en tarjeta con borde. */
export default function UsersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: sessionUser } = useSession();
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [search, setSearch] = useState("");
  const [welcomeTarget, setWelcomeTarget] = useState<WelcomeTarget | null>(null);

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });

  const pendingWelcome = users.filter(isWelcomePending).length;

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((user) =>
      [user.fullName, user.username, user.email].some((v) => v?.toLowerCase().includes(q))
    );
  }, [users, search]);

  const deleteMutation = useMutation({
    mutationFn: async (user: User) => {
      const response = await fetch(`/api/users/${user.idUser}`, { method: "DELETE" });
      return readUserResponse<{ ok: true }>(response, "No se pudo eliminar el usuario.");
    },
    onSuccess: () => {
      setUserToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumb="Usuarios"
        title="Usuarios"
        size="md"
        actions={
          <>
            {pendingWelcome > 0 && (
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-full px-4 text-sm max-sm:col-span-2"
                onClick={() => setWelcomeTarget({ count: pendingWelcome })}
              >
                <Mail /> Enviar bienvenidas ({pendingWelcome})
              </Button>
            )}
            <Link
              href="/dashboard/users/new"
              className={cn(buttonVariants(), "h-10 rounded-full px-5 text-sm max-sm:col-span-2")}
            >
              <Plus /> Nuevo usuario
            </Link>
          </>
        }
      />

      <div className="mt-2 flex items-center gap-3">
        <SearchInput
          variant="soft"
          className="min-w-0"
          placeholder="Buscar por nombre o correo"
          value={search}
          onChange={setSearch}
        />
      </div>

      <ListCard
        outlined
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && filteredUsers.length === 0}
        emptyIcon={UserX}
        emptyTitle="No se encontraron usuarios"
      >
        <UsersTable
          users={filteredUsers}
          currentUserId={sessionUser?.idUser}
          onEdit={(user) => router.push(`/dashboard/users/${user.idUser}/edit`)}
          onDelete={(user) => {
            deleteMutation.reset();
            setUserToDelete(user);
          }}
          onSendWelcome={(user) => setWelcomeTarget({ count: 1, user })}
        />
      </ListCard>

      <WelcomeEmailDialog target={welcomeTarget} onClose={() => setWelcomeTarget(null)} />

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
