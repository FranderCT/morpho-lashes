import Link from "next/link";
import { SiteMenu } from "@/components/landing/site-menu";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/servicios", label: "Servicios" },
  { href: "/#sobre-nosotros", label: "Sobre nosotros" },
  { href: "/#contacto", label: "Contacto" },
];

/** Barra fija de las páginas públicas. «Agendar cita» siempre visible; en móvil el resto va en el menú hamburguesa. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex w-full max-w-[84rem] items-center gap-1 px-4 min-[360px]:gap-2 sm:px-6 md:gap-6 lg:px-12">
        <Link href="/" className="mr-auto py-6">
          <Logo variant="horizontal" className="w-28 min-[375px]:w-32 min-[390px]:w-36 sm:w-44 lg:w-56" />
        </Link>
        <nav aria-label="Principal" className="max-md:hidden">
          <ul className="flex gap-6 lg:gap-10">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-lg underline-offset-8 hover:underline lg:text-xl">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/agendar" className={cn(buttonVariants(), "h-12 rounded-full px-4 text-sm min-[375px]:text-base sm:px-7 lg:h-14 lg:px-9 lg:text-lg")}>
          Agendar cita
        </Link>
        <SiteMenu links={LINKS} />
      </div>
    </header>
  );
}
