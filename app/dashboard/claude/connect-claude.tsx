"use client";

import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { buildClaudeConnectUrl } from "@/lib/claude-connect";
import { roleLabels, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

type ConnectClaudeProps = {
  mcpUrl: string;
  role: Role;
};

export function ConnectClaude({ mcpUrl, role }: ConnectClaudeProps) {
  const connectUrl = buildClaudeConnectUrl(mcpUrl);

  return (
    <div className="mt-4 flex flex-col gap-6">
      <a
        href={connectUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          buttonVariants(),
          "h-12 w-full max-w-sm rounded-full px-6 text-[15px] sm:w-auto"
        )}
      >
        Conectar con Claude
        <ExternalLink />
      </a>

      <p className="max-w-lg text-sm text-muted-foreground">
        Se abre Claude con Morpho Lash ya listo. Confirma, inicia sesión con tu
        cuenta Morpho y autoriza. Queda disponible también en el celular, con
        permisos de {roleLabels[role]}.
      </p>
    </div>
  );
}
