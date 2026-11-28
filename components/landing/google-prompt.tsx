"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useSession } from "@/hooks/useSession";

const DISMISSED_KEY = "google-prompt-dismissed";

/**
 * Invitación a entrar con Google al llegar al sitio. Solo para quien no tiene sesión;
 * si la cierra, no vuelve a salir hasta su próxima visita (sessionStorage).
 */
export function GooglePrompt() {
  const pathname = usePathname();
  const { isError: signedOut } = useSession();
  // En el servidor y al hidratar `signedOut` es false, así que leer sessionStorage aquí no desalinea nada.
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(DISMISSED_KEY) !== null,
  );

  function dismiss() {
    sessionStorage.setItem(DISMISSED_KEY, "1");
    setDismissed(true);
  }

  return (
    <Dialog open={signedOut && !dismissed} onOpenChange={(open) => !open && dismiss()}>
      <DialogContent className="justify-items-center gap-5 rounded-3xl p-6 pt-8 text-center">
        <Logo className="w-36" />
        <div className="flex flex-col gap-2">
          <DialogTitle className="text-2xl font-semibold">Inicia sesión</DialogTitle>
          <DialogDescription className="text-[15px]">
            Entra con tu cuenta de Google para agendar tu cita más rápido.
          </DialogDescription>
        </div>
        <div className="flex w-full flex-col gap-2">
          <GoogleSignInButton returnTo={pathname} />
          <Button variant="ghost" className="h-12 w-full rounded-full text-[15px]" onClick={dismiss}>
            Ahora no
          </Button>
        </div>
        <Link href="/privacidad" onClick={dismiss} className="text-sm underline underline-offset-4">
          Política de privacidad
        </Link>
      </DialogContent>
    </Dialog>
  );
}
