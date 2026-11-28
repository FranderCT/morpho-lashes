"use client";

import { PageHeader } from "@/components/page-header";
import { UserForm } from "../user-form";

export default function NewUserPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        crumb={[{ label: "Usuarios", href: "/dashboard/users" }, { label: "Nuevo usuario" }]}
        title="Nuevo usuario"
        size="lg"
      />
      <div className="mt-2">
        <UserForm user={null} />
      </div>
    </div>
  );
}
