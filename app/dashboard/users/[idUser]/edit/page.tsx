"use client";

import { useQuery } from "@tanstack/react-query";
import { UserX } from "lucide-react";
import { useParams } from "next/navigation";
import { Notice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchUsers } from "../../types";
import { UserForm } from "../../user-form";

export default function EditUserPage() {
  const { idUser } = useParams<{ idUser: string }>();
  const { data: users, isLoading } = useQuery({ queryKey: ["users"], queryFn: fetchUsers });
  const user = users?.find((u) => u.idUser === idUser);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        crumb={[{ label: "Usuarios", href: "/dashboard/users" }, { label: "Editar usuario" }]}
        title="Editar usuario"
        size="lg"
      />
      <div className="mt-2">
        {isLoading ? (
          <Skeleton className="h-96 w-full rounded-xl" />
        ) : user ? (
          <UserForm key={user.idUser} user={user} />
        ) : (
          <Notice icon={UserX} title="Usuario no encontrado" text="Puede que haya sido eliminado." />
        )}
      </div>
    </div>
  );
}
