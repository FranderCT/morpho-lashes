import Link from "next/link";
import { PRODUCT_NAME } from "@/components/brand-mark";

/** Pie de las páginas públicas. */
export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[84rem] px-6 text-sm lg:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-t py-6">
        <p>
          © {new Date().getFullYear()} {PRODUCT_NAME}
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/privacidad" className="underline-offset-4 hover:underline">
            Política de privacidad
          </Link>
          <Link href="/login" className="underline-offset-4 hover:underline">
            Iniciar sesión
          </Link>
        </div>
      </div>
    </footer>
  );
}
