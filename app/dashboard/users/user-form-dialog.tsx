"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { User, UserFormValues } from "./types";

function initialFormValues(editingUser: User | null): UserFormValues {
  if (!editingUser) {
    return { username: "", email: "", password: "" };
  }
  return {
    username: editingUser.username,
    email: editingUser.email,
    password: "",
  };
}

type UserFormDialogProps = {
  open: boolean;
  editingUser: User | null;
  isPending: boolean;
  errorMessage?: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: UserFormValues) => void;
};

export function UserFormDialog({
  open,
  editingUser,
  isPending,
  errorMessage,
  onOpenChange,
  onSubmit,
}: UserFormDialogProps) {
  const [formValues, setFormValues] = useState(() =>
    initialFormValues(editingUser)
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(formValues);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editingUser ? "Editar usuario" : "Nuevo usuario"}</DialogTitle>
          <DialogDescription>
            {editingUser
              ? "Actualiza sus datos. Deja la contraseña vacía para conservar la actual."
              : "Crea las credenciales que usará para ingresar al dashboard."}
          </DialogDescription>
        </DialogHeader>

        <form id="user-form" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="username">Nombre de usuario</FieldLabel>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                minLength={3}
                maxLength={32}
                required
                disabled={isPending}
                value={formValues.username}
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    username: event.target.value,
                  }))
                }
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={isPending}
                value={formValues.email}
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="password">
                {editingUser ? "Nueva contraseña" : "Contraseña"}
              </FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required={!editingUser}
                disabled={isPending}
                value={formValues.password}
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
              />
              <FieldDescription>Mínimo 8 caracteres.</FieldDescription>
            </Field>

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}
          </FieldGroup>
        </form>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button type="submit" form="user-form" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {editingUser ? "Guardar cambios" : "Crear usuario"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
