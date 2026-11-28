import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#servicios", label: "Servicios" },
  { href: "#sobre-nosotros", label: "Sobre nosotros" },
  { href: "#contacto", label: "Contacto" },
];

/** Barra fija de la landing. En móvil los enlaces bajan a una segunda fila. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex w-full max-w-[84rem] flex-wrap items-center justify-between gap-x-6 px-6 lg:px-12">
        <a href="#inicio" className="py-4">
          <Logo variant="horizontal" className="w-32 sm:w-40" />
        </a>
        <nav aria-label="Principal" className="order-last w-full md:order-none md:ml-auto md:w-auto">
          <ul className="flex justify-between gap-6 pb-3 md:justify-end md:pb-0">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="text-base underline-offset-8 hover:underline">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/agendar" className={cn(buttonVariants(), "h-11 rounded-full px-6 text-sm sm:text-base")}>
          Agendar cita
        </Link>
      </div>
    </header>
  );
}
