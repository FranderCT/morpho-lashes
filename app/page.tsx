import Link from "next/link";
import { PRODUCT_NAME } from "@/components/brand-mark";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col items-center bg-background px-6">
      <main className="flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-10 py-12 text-center">
        <h1 className="w-full">
          <Logo className="mx-auto w-full max-w-80" />
        </h1>
        <p className="text-lg text-muted-foreground">Agenda tu cita de pestañas.</p>
        <div className="flex w-full flex-col gap-3">
          <Link href="/agendar" className={cn(buttonVariants(), "h-12 w-full rounded-full text-base")}>
            Agendar cita
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "h-12 w-full rounded-full text-base")}>
            Iniciar sesión
          </Link>
        </div>
      </main>
      <p className="pb-8 text-xs text-muted-foreground">© {new Date().getFullYear()} {PRODUCT_NAME}</p>
    </div>
  );
}
