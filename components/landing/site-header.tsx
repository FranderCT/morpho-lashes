import Link from "next/link";
import { SiteMenu } from "@/components/landing/site-menu";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#servicios", label: "Servicios" },
  { href: "#sobre-nosotros", label: "Sobre nosotros" },
  { href: "#contacto", label: "Contacto" },
];

/** Barra fija de la landing. «Agendar cita» siempre visible; en móvil el resto va en el menú hamburguesa. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex w-full max-w-[84rem] items-center gap-2 px-4 sm:px-6 md:gap-6 lg:px-12">
        <a href="#inicio" className="mr-auto py-4">
          <Logo variant="horizontal" className="w-28 sm:w-40" />
        </a>
        <nav aria-label="Principal" className="max-md:hidden">
          <ul className="flex gap-6">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="text-base underline-offset-8 hover:underline">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/agendar" className={cn(buttonVariants(), "h-11 rounded-full px-5 text-sm sm:px-6 sm:text-base")}>
          Agendar cita
        </Link>
        <SiteMenu links={LINKS} />
      </div>
    </header>
  );
}
