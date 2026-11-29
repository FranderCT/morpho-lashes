"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { readUserResponse, type User } from "./types";

/** A quién se le va a enviar: una clienta (`user`) o todas las pendientes. */
export type WelcomeTarget = { count: number; user?: User };

type Result = { sent: number; failed: number; remaining: number };

const emails = (count: number) => `${count} ${count === 1 ? "correo" : "correos"}`;

function summary({ sent, failed, remaining }: Result) {
  const parts = [sent > 0 ? `Se ${sent === 1 ? "envió" : "enviaron"} ${emails(sent)}.` : "No se envió ningún correo."];
  if (failed > 0) parts.push(`No se pudo enviar ${emails(failed)}: revisa la configuración de Brevo.`);
  if (remaining > 0) {
    parts.push(`${remaining === 1 ? "Queda 1 clienta pendiente" : `Quedan ${remaining} clientas pendientes`}.`);
  }
  return parts.join(" ");
}

/** Confirma antes de enviar (son correos reales) y muestra el resultado. */
export function WelcomeEmailDialog({ target, onClose }: { target: WelcomeTarget | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const send = useMutation({
    mutationFn: async (to: WelcomeTarget) => {
      const response = await fetch("/api/users/welcome-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idUser: to.user?.idUser }),
      });
      return readUserResponse<Result>(response, "No se pudo enviar la bienvenida.");
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  function close() {
    if (send.isPending) return;
    send.reset();
    onClose();
  }

  if (target && send.data) {
    return (
      <Dialog open onOpenChange={(open) => !open && close()}>
        <DialogContent className="gap-0 rounded-2xl p-7 sm:max-w-md">
          <DialogTitle className="text-xl leading-tight font-semibold">Correo de bienvenida</DialogTitle>
          <DialogDescription className="mt-2 text-[15px] leading-relaxed" role="status">
            {summary(send.data)}
          </DialogDescription>
          <Button type="button" className="mt-6 h-10 justify-self-end rounded-full px-6 text-sm" onClick={close}>
            Listo
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <ConfirmDialog
      open={!!target}
      icon={Mail}
      tone="primary"
      title={target?.user ? "¿Enviar la bienvenida?" : `¿Enviar ${emails(target?.count ?? 0)} de bienvenida?`}
      description={
        target?.user ? (
          <>
            Se enviará a <strong>{target.user.email}</strong>.
          </>
        ) : (
          "Se enviará a las clientas que aún no lo han recibido (máximo 50 por vez)."
        )
      }
      confirmLabel="Enviar"
      pendingLabel="Enviando…"
      pending={send.isPending}
      error={send.error?.message}
      onConfirm={() => target && send.mutate(target)}
      onClose={close}
    />
  );
}
