import { cookies } from "next/headers";
import { Notice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { getMcpResourceUrl } from "@/lib/app-url";
import { verifyJwt } from "@/lib/jwt";
import { AlertTriangle } from "lucide-react";
import { ConnectClaude } from "./connect-claude";

export default async function ClaudeConnectPage() {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifyJwt(token) : null;

  let mcpUrl: string | null = null;
  let configError = false;
  try {
    mcpUrl = getMcpResourceUrl();
  } catch {
    configError = true;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumb="Claude"
        title="Conectar Claude"
        description="Usa Morpho Lash desde la app de Claude en el celular o en la web."
        size="md"
      />

      {configError || !mcpUrl ? (
        <Notice
          icon={AlertTriangle}
          title="Falta configurar APP_URL"
          text="Define APP_URL con la URL pública HTTPS de Morpho para poder compartir el conector MCP con Claude."
        />
      ) : session ? (
        <ConnectClaude mcpUrl={mcpUrl} role={session.role} />
      ) : (
        <Notice
          icon={AlertTriangle}
          title="Sesión requerida"
          text="Vuelve a iniciar sesión para conectar Claude con tu cuenta Morpho."
        />
      )}
    </div>
  );
}
