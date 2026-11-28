"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { AUTH_BUTTON_CLASS } from "@/components/auth-shell"
import { GoogleSignInButton } from "@/components/google-sign-in-button"
import { FormAlert, OutlinedPasswordField, OutlinedTextField } from "@/components/outlined-fields"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { homePathForRole, type Role } from "@/lib/roles"

const oauthErrorMessages: Record<string, string> = {
  GOOGLE_CANCELLED: "Cancelaste el inicio de sesión con Google.",
  GOOGLE_INVALID_STATE: "La sesión de Google expiró. Intenta de nuevo.",
  GOOGLE_FAILED: "No se pudo iniciar sesión con Google. Intenta de nuevo.",
  ACCOUNT_DISABLED: "Esta cuenta está desactivada.",
}

function safeReturnTo(value?: string): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null
  return value
}

type LoginFormProps = {
  oauthError?: string
  returnTo?: string
}

/** Google arriba, separador «o» y correo/contraseña (diseño de planillas-cr). */
export function LoginForm({ oauthError, returnTo }: LoginFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(
    oauthError ? (oauthErrorMessages[oauthError] ?? oauthErrorMessages.GOOGLE_FAILED) : null
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const response = await fetch("/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        setError("Correo o contraseña incorrectos.")
        return
      }

      const { user } = (await response.json()) as { user: { role: Role } }
      const target = safeReturnTo(returnTo)
      router.push(
        target && (user.role !== "CLIENT" || !target.startsWith("/dashboard"))
          ? target
          : homePathForRole(user.role)
      )
      router.refresh()
    } catch {
      setError("No se pudo conectar con el servidor. Intenta de nuevo.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error && <FormAlert message={error} />}
      <GoogleSignInButton returnTo={returnTo} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />o<span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <OutlinedTextField
          id="email"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          aria-invalid={!!error || undefined}
          required
        />
        <OutlinedPasswordField
          id="password"
          label="Contraseña"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          aria-invalid={!!error || undefined}
          required
        />
        <Button type="submit" disabled={isSubmitting} className={`mt-1 ${AUTH_BUTTON_CLASS}`}>
          {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
          {isSubmitting ? "Ingresando…" : "Iniciar sesión"}
        </Button>
      </form>
    </div>
  )
}
