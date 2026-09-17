"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Lock, Mail } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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

      router.push("/dashboard")
      router.refresh()
    } catch {
      setError("No se pudo conectar con el servidor. Intenta de nuevo.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-10", className)} {...props}>
      <div>
        <p className="font-[family-name:var(--font-display)] text-3xl italic text-foreground">
          Bienvenida de nuevo
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Inicia sesión para continuar en tu panel.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <FieldGroup className="gap-6">
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="email">Correo</FieldLabel>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="tucorreo@ejemplo.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={!!error || undefined}
                autoComplete="email"
                className="h-11 pl-9"
                required
              />
            </div>
          </Field>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="password">Contraseña</FieldLabel>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Tu contraseña"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={!!error || undefined}
                autoComplete="current-password"
                className="h-11 pr-9 pl-9"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            {error ? <FieldDescription>{error}</FieldDescription> : null}
          </Field>
          <Field>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 bg-[#1b1512] text-[#f6efe6] hover:bg-[#2a221d]"
            >
              {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
              Iniciar sesión
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </div>
  )
}
