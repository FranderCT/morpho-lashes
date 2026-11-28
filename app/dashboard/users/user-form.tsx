"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FormCard,
  FormCardActions,
  FormSection,
  OutlinedPasswordField,
  OutlinedTextField,
  RadioListField,
} from "@/components/outlined-fields";
import { useSession } from "@/hooks/useSession";
import type { Role } from "@/lib/roles";
import { readUserResponse, type User } from "./types";

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Admin", description: "Gestiona citas y servicios del estudio." },
  { value: "SUPER_ADMIN", label: "Super admin", description: "Todo lo anterior y además administra usuarios." },
  { value: "CLIENT", label: "Clienta", description: "Solo agenda sus citas desde la página de reservas." },
];

type Errors = Partial<Record<"username" | "email" | "password" | "confirm", string>>;

/** Formulario de usuario estilo Google (planillas-cr `usuario-form.ai`): tarjeta por secciones. */
export function UserForm({ user }: { user: User | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const isSelf = !!user && user.idUser === session?.idUser;

  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "ADMIN");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const save = useMutation({
    mutationFn: async () => {
      const payload = { username, email, role, ...(password ? { password } : {}) };
      const response = await fetch(user ? `/api/users/${user.idUser}` : "/api/users", {
        method: user ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return readUserResponse<{ user: User }>(
        response,
        user ? "No se pudo actualizar el usuario." : "No se pudo crear el usuario.",
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      if (isSelf) void queryClient.invalidateQueries({ queryKey: ["session"] });
      router.push("/dashboard/users");
    },
  });

  function validate(): Errors {
    const next: Errors = {};
    if (username.trim().length < 3) next.username = "Mínimo 3 caracteres";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Ingresa un correo válido";
    if (password && password.length < 8) next.password = "Mínimo 8 caracteres";
    if (password && confirm !== password) next.confirm = "Las contraseñas no coinciden";
    return next;
  }

  function handleSubmit() {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) save.mutate();
  }

  return (
    <FormCard onSubmit={handleSubmit}>
      <FormSection id="user-basic" title="Información básica">
        <OutlinedTextField
          label="Nombre de usuario"
          required
          autoComplete="username"
          maxLength={32}
          value={username}
          onChange={setUsername}
          error={errors.username}
          disabled={save.isPending}
        />
        <OutlinedTextField
          label="Correo electrónico"
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          error={errors.email}
          disabled={save.isPending}
          description="Con este correo puede entrar usando «Continuar con Google»."
        />
      </FormSection>

      <FormSection
        id="user-role"
        title="Rol"
        note={isSelf ? "No puedes cambiar tu propio rol." : undefined}
      >
        <RadioListField
          name="role"
          labelledBy="user-role"
          value={role}
          onChange={(v) => setRole(v as Role)}
          options={ROLE_OPTIONS}
          disabled={isSelf || save.isPending}
        />
      </FormSection>

      <FormSection
        id="user-password"
        title="Contraseña"
        note={user ? "Déjala vacía para conservar la actual." : "Opcional: sin contraseña entra solo con Google."}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <OutlinedPasswordField
            label={user ? "Nueva contraseña" : "Contraseña"}
            value={password}
            onChange={setPassword}
            error={errors.password}
            description="Mínimo 8 caracteres"
            disabled={save.isPending}
          />
          <OutlinedPasswordField
            label="Confirmar contraseña"
            value={confirm}
            onChange={setConfirm}
            error={errors.confirm}
            disabled={save.isPending || !password}
          />
        </div>
      </FormSection>

      <FormCardActions
        isSubmitting={save.isPending}
        label={user ? "Guardar cambios" : "Crear usuario"}
        pendingLabel={user ? "Guardando…" : "Creando…"}
        onCancel={() => router.push("/dashboard/users")}
        error={save.error?.message}
      />
    </FormCard>
  );
}
