import Link from "next/link";
import { connection } from "next/server";
import { listActiveServices } from "@/app/api/services/repository";
import { AboutSection } from "@/components/landing/about-section";
import { ContactSection } from "@/components/landing/contact-section";
import { GooglePrompt } from "@/components/landing/google-prompt";
import { HeroButterflies } from "@/components/landing/hero-butterflies";
import { toServiceCards } from "@/components/landing/service-card";
import { ServicesCarousel } from "@/components/landing/services-carousel";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export default async function Home() {
  // El catálogo se edita desde el panel, así que se consulta en cada visita y no durante el build.
  await connection();

  const services = toServiceCards(await listActiveServices());

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />

      <main className="w-full flex-1">
        {/* El hero va a todo lo ancho para que las mariposas usen toda la pantalla. */}
        <section className="relative isolate flex min-h-[calc(100svh-6rem)] flex-col items-center justify-center overflow-hidden px-6 py-20 text-center">
          <HeroButterflies />
          <h1 className="max-w-4xl text-5xl leading-[1.05] font-bold! tracking-tight text-balance sm:text-7xl lg:text-8xl">
            Agenda tu cita de pestañas
          </h1>
          <p className="mt-6 max-w-xl text-lg text-balance sm:text-xl">
            Ingrese a agendar cita para elegir un horario disponible
          </p>
          <div className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link href="/agendar" className={cn(buttonVariants(), "h-14 rounded-full px-10 text-base")}>
              Agendar cita
            </Link>
            <Link
              href="/servicios"
              className={cn(buttonVariants({ variant: "outline" }), "h-14 rounded-full border-primary px-10 text-base")}
            >
              Ver servicios
            </Link>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[84rem] px-6 lg:px-12">
          <section id="servicios" className="scroll-mt-28 border-t py-16 md:py-24">
            <ServicesCarousel services={services} />
          </section>

          <AboutSection />

          <ContactSection />
        </div>
      </main>

      <SiteFooter />
      <GooglePrompt />
    </div>
  );
}
