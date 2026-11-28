"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { roleLabels, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

const CLAUDE_CONNECTORS_URL = "https://claude.ai/settings/connectors";

const STEPS = [
  "Abre los conectores de Claude (web o Desktop).",
  "Pulsa Add custom connector e indica un nombre, por ejemplo Morpho Lash.",
  "Pega la URL del servidor MCP y continúa.",
  "Inicia sesión con tu cuenta Morpho y autoriza el acceso.",
  "En el celular, el conector aparece solo: no hace falta volver a configurarlo.",
] as const;

const CAPABILITIES: Record<Role, string[]> = {
  CLIENT: [
    "Ver servicios y horarios disponibles",
    "Reservar citas a tu nombre",
    "Consultar tus próximas citas",
  ],
  ADMIN: [
    "Todo lo de una clienta",
    "Crear, liberar y confirmar horarios",
    "Gestionar el catálogo de servicios",
  ],
  SUPER_ADMIN: [
    "Todo lo de admin",
    "Crear y administrar usuarios del equipo",
  ],
};

type ConnectClaudeProps = {
  mcpUrl: string;
  role: Role;
};

export function ConnectClaude({ mcpUrl, role }: ConnectClaudeProps) {
  const [copied, setCopied] = useState(false);

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(mcpUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">URL del conector</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 truncate rounded-xl border bg-muted/40 px-4 py-3 font-mono text-sm">
            {mcpUrl}
          </code>
          <Button
            type="button"
            variant="secondary"
            className="h-11 shrink-0 rounded-full px-5"
            onClick={() => void copyUrl()}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Copiada" : "Copiar URL"}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Claude se conecta a esta URL desde la nube de Anthropic. Tiene que ser
          pública (HTTPS). Con esta sesión ({roleLabels[role]}) Claude usará
          exactamente tus permisos Morpho.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Pasos</h2>
        <ol className="overflow-hidden rounded-xl border bg-card">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className={cn(
                "flex gap-4 px-5 py-4 text-sm",
                index < STEPS.length - 1 && "border-b"
              )}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                {index + 1}
              </span>
              <span className="pt-1 text-muted-foreground">{step}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href={CLAUDE_CONNECTORS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants(), "h-11 rounded-full px-5")}
          >
            Abrir conectores de Claude
            <ExternalLink />
          </a>
          <Button
            type="button"
            variant="secondary"
            className="h-11 rounded-full px-5"
            onClick={() => void copyUrl()}
          >
            {copied ? <Check /> : <Copy />}
            Copiar URL y continuar en Claude
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Qué podrá hacer Claude</h2>
        <ul className="overflow-hidden rounded-xl border bg-card">
          {CAPABILITIES[role].map((item, index) => (
            <li
              key={item}
              className={cn(
                "px-5 py-3.5 text-sm text-muted-foreground",
                index < CAPABILITIES[role].length - 1 && "border-b"
              )}
            >
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
