import Link from "next/link";
import { connection } from "next/server";
import { listActiveServices } from "@/app/api/services/repository";
import { PRODUCT_NAME } from "@/components/brand-mark";
import { ContactSection } from "@/components/landing/contact-section";
import { ServicesCarousel } from "@/components/landing/services-carousel";
import { SiteHeader } from "@/components/landing/site-header";
import { buttonVariants } from "@/components/ui/button-variants";
import { groupServicesByCategory } from "@/lib/format-service";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Por ahora el estudio solo trabaja pestañas: estas categorías no se publican en la landing. */
const HIDDEN_CATEGORIES = new Set(["cejas"]);

/** Recortes provisionales para los servicios que aún no tienen foto subida desde el panel. */
const PLACEHOLDER_PHOTOS = [1, 2, 3, 4, 5].map((n) => `/servicios-provisional/pestanas-${n}.jpg`);

export default async function Home() {
  // El catálogo se edita desde el panel, así que se consulta en cada visita y no durante el build.
  await connection();

  const services = (await listActiveServices()).filter(
    (service) => !HIDDEN_CATEGORIES.has(service.category.trim().toLowerCase()),
  );
  // Una sola tira, ordenada por categoría.
  const carouselServices = groupServicesByCategory(services)
    .flatMap((group) => group.services)
    .map(({ idService, name, description, durationMinutes, priceCents, imageUrl }, index) => ({
      idService,
      name,
      description,
      durationMinutes,
      priceCents,
      photo: imageUrl ?? PLACEHOLDER_PHOTOS[index % PLACEHOLDER_PHOTOS.length],
      hasOwnPhoto: Boolean(imageUrl),
    }));

  return (
    <div id="inicio" className="flex min-h-svh flex-col bg-background">
      <SiteHeader />

      <main className="mx-auto w-full max-w-[84rem] flex-1 px-6 lg:px-12">
        <section className="flex flex-col items-center py-20 text-center md:py-32">
          <h1 className="max-w-4xl text-5xl leading-[1.05] font-bold! tracking-tight text-balance sm:text-7xl lg:text-8xl">
            Agenda tu cita de pestañas
          </h1>
          <p className="mt-6 max-w-xl text-lg text-balance sm:text-xl">
            Elige un horario disponible.
          </p>
          <div className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link href="/agendar" className={cn(buttonVariants(), "h-14 rounded-full px-10 text-base")}>
              Agendar cita
            </Link>
            <a
              href="#servicios"
              className={cn(buttonVariants({ variant: "outline" }), "h-14 rounded-full border-primary px-10 text-base")}
            >
              Ver servicios
            </a>
          </div>
        </section>

        <section id="servicios" className="scroll-mt-32 border-t py-16 md:scroll-mt-24 md:py-24">
          <ServicesCarousel services={carouselServices} />
        </section>

        <section id="sobre-nosotros" className="scroll-mt-32 border-t py-16 md:scroll-mt-24 md:py-24">
          <h2 className="text-4xl tracking-tight sm:text-5xl">Sobre nosotros</h2>
          <p className="mt-6 max-w-2xl text-lg whitespace-pre-line">
            {SITE.about || "[Texto sobre el estudio pendiente]"}
          </p>
        </section>

        <ContactSection />
      </main>

      <footer className="mx-auto w-full max-w-[84rem] px-6 text-sm lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t py-6">
          <p>
            © {new Date().getFullYear()} {PRODUCT_NAME}
          </p>
          <Link href="/login" className="underline-offset-4 hover:underline">
            Iniciar sesión
          </Link>
        </div>
      </footer>
    </div>
  );
}
