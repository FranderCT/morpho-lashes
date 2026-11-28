"use client";

import { useState } from "react";
import { AUTH_BUTTON_CLASS } from "@/components/auth-shell";
import { FormAlert } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type ConsentFormProps = {
  clientId: string;
  clientName: string | null;
  redirectUri: string;
  state?: string;
  codeChallenge?: string;
  codeChallengeMethod?: "S256" | "plain";
  userLabel: string;
  scopes: string[];
};

export function McpConsentForm({
  clientId,
  clientName,
  redirectUri,
  state,
  codeChallenge,
  codeChallengeMethod,
  userLabel,
  scopes,
}: ConsentFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"approve" | "deny" | null>(null);

  async function decide(decision: "approve" | "deny") {
    setError(null);
    setPending(decision);

    try {
      const response = await fetch("/api/oauth/authorize/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          redirect_uri: redirectUri,
          state,
          code_challenge: codeChallenge,
          code_challenge_method: codeChallengeMethod,
          decision,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        redirectTo?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.redirectTo) {
        setError("No se pudo completar la autorización. Intenta de nuevo.");
        return;
      }

      window.location.href = data.redirectTo;
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error && <FormAlert message={error} />}
      <div className="rounded-2xl border border-border/80 bg-muted/30 px-4 py-3 text-sm">
        <p className="font-medium text-foreground">
          {clientName?.trim() || "Claude"} quiere acceder a Morpho Lash
        </p>
        <p className="mt-1 text-muted-foreground">
          Sesión: {userLabel}
        </p>
        <p className="mt-2 text-muted-foreground">
          Permisos: {scopes.join(", ")}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="button"
          className={AUTH_BUTTON_CLASS}
          disabled={pending !== null}
          onClick={() => decide("approve")}
        >
          {pending === "approve" ? <Spinner data-icon="inline-start" /> : null}
          Autorizar
        </Button>
        <Button
          type="button"
          variant="secondary"
          className={AUTH_BUTTON_CLASS}
          disabled={pending !== null}
          onClick={() => decide("deny")}
        >
          {pending === "deny" ? <Spinner data-icon="inline-start" /> : null}
          Denegar
        </Button>
      </div>
    </div>
  );
}
