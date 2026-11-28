import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { verifyJwt } from "@/lib/jwt";
import { scopesForRole } from "@/lib/mcp-scopes";
import { getClientForAuthorize } from "@/modules/mcp-oauth/service";
import { cookies } from "next/headers";
import { McpConsentForm } from "./consent-form";

type SearchParams = {
  response_type?: string;
  client_id?: string;
  redirect_uri?: string;
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  scope?: string;
  error?: string;
};

function buildReturnTo(params: SearchParams) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string" && value.length > 0) {
      query.set(key, value);
    }
  }
  const qs = query.toString();
  return qs ? `/mcp/oauth/authorize?${qs}` : "/mcp/oauth/authorize";
}

function errorRedirect(redirectUri: string | undefined, error: string, state?: string) {
  if (!redirectUri) {
    return null;
  }
  try {
    const url = new URL(redirectUri);
    url.searchParams.set("error", error);
    if (state) url.searchParams.set("state", state);
    return url.toString();
  } catch {
    return null;
  }
}

export default async function McpAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const {
    response_type,
    client_id,
    redirect_uri,
    state,
    code_challenge,
    code_challenge_method,
    error: oauthError,
  } = params;

  if (response_type && response_type !== "code") {
    const dest = errorRedirect(redirect_uri, "unsupported_response_type", state);
    if (dest) redirect(dest);
  }

  if (!client_id || !redirect_uri) {
    return (
      <AuthShell
        crumb="Claude"
        title="Solicitud inválida"
        description="Faltan parámetros OAuth (client_id o redirect_uri)."
      >
        <p className="text-center text-sm text-muted-foreground">
          Vuelve a conectar el conector desde Claude.
        </p>
      </AuthShell>
    );
  }

  const clientResult = await getClientForAuthorize(client_id, redirect_uri);
  if ("error" in clientResult) {
    const dest = errorRedirect(
      redirect_uri,
      clientResult.error === "INVALID_REDIRECT_URI"
        ? "invalid_request"
        : "invalid_client",
      state
    );
    if (dest) redirect(dest);

    return (
      <AuthShell
        crumb="Claude"
        title="Cliente no reconocido"
        description="Este conector no está registrado en Morpho Lash."
      >
        <p className="text-center text-sm text-muted-foreground">
          Vuelve a agregar el conector en Claude para registrarlo de nuevo.
        </p>
      </AuthShell>
    );
  }

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const session = sessionToken ? await verifyJwt(sessionToken) : null;
  const returnTo = buildReturnTo(params);

  if (!session) {
    return (
      <AuthShell
        crumb="Claude"
        title="Conecta Claude"
        description="Inicia sesión en Morpho Lash para autorizar el acceso desde Claude."
      >
        <LoginForm oauthError={oauthError} returnTo={returnTo} />
      </AuthShell>
    );
  }

  const scopes = scopesForRole(session.role);
  const method =
    code_challenge_method === "plain" || code_challenge_method === "S256"
      ? code_challenge_method
      : undefined;

  return (
    <AuthShell
      crumb="Claude"
      title="Autorizar Claude"
      description="Claude podrá gestionar Morpho Lash con los permisos de tu cuenta."
    >
      <McpConsentForm
        clientId={client_id}
        clientName={clientResult.client.clientName}
        redirectUri={redirect_uri}
        state={state}
        codeChallenge={code_challenge}
        codeChallengeMethod={method}
        userLabel={session.email}
        scopes={scopes}
      />
    </AuthShell>
  );
}
