import { AuthShell } from "@/components/auth-shell"
import { LoginForm } from "@/components/login-form"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; returnTo?: string }>
}) {
  const { error, returnTo } = await searchParams

  return (
    <AuthShell
      title="Inicia sesión"
      description="Ingresa a Morpho Lashes para agendar tu cita."
    >
      <LoginForm oauthError={error} returnTo={returnTo} />
    </AuthShell>
  )
}
