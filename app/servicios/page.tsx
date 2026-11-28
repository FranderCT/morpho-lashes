import type { Metadata } from "next";
import { connection } from "next/server";
import { listActiveServices } from "@/app/api/services/repository";
import { GooglePrompt } from "@/components/landing/google-prompt";
import { ServiceCard, toServiceCards } from "@/components/landing/service-card";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { groupServicesByCategory } from "@/lib/format-service";

export const metadata: Metadata = {
  title: "Servicios",
  description: "Servicios de pestañas de Morpho Lash: precios y duración.",
};

export default async function ServiciosPage() {
  // El catálogo se edita desde el panel, así que se consulta en cada visita y no durante el build.
  await connection();

  const groups = groupServicesByCategory(toServiceCards(await listActiveServices()));

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />

      <main className="mx-auto w-full max-w-[84rem] flex-1 px-6 pt-6 pb-16 md:pb-24 lg:px-12">
        <PageBreadcrumb home={{ label: "Inicio", href: "/" }} items={[{ label: "Servicios" }]} />
        <h1 className="mt-6 text-4xl tracking-tight sm:text-5xl">Servicios</h1>

        {groups.length === 0 ? (
          <p className="mt-8 text-lg">Aún no hay servicios publicados.</p>
        ) : (
          groups.map((group, groupIndex) => (
            <section key={group.category} aria-label={group.category} className="mt-12">
              <h2 className="border-b pb-3 text-2xl sm:text-3xl">{group.category}</h2>
              <ul className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {group.services.map((service, index) => (
                  <li key={service.idService} className="flex flex-col">
                    <ServiceCard service={service} eager={groupIndex === 0 && index < 3} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>

      <SiteFooter />
      <GooglePrompt />
    </div>
  );
}
