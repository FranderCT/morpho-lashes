import Image from "next/image";
import { Logo } from "@/components/logo";
import { SITE } from "@/lib/site";

/** Marco en arco con los colores del logo: línea moka, borde grueso café y placa con el logotipo. */
function ArchPortrait() {
  // El radio superior (14rem) es la mitad del ancho máximo, así el arco queda de medio punto.
  return (
    <figure className="relative mx-auto w-full max-w-md pb-7">
      <div className="rounded-t-[14rem] rounded-b-[2.5rem] border-2 border-(--brand-sub) p-2.5">
        <div className="rounded-t-[14rem] rounded-b-[2rem] bg-(--brand-main) p-2.5">
          <div className="relative aspect-[3/4] overflow-hidden rounded-t-[14rem] rounded-b-[1.5rem] border-4 border-background">
            <Image
              src="/sobre-nosotros.jpg"
              alt="Profesional de Morpho Lash"
              fill
              sizes="(min-width: 480px) 420px, 90vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>
      <figcaption className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full border-2 border-(--brand-main) bg-background px-7 py-3.5">
        <Logo variant="horizontal" className="w-36" />
      </figcaption>
    </figure>
  );
}

export function AboutSection() {
  return (
    <section id="sobre-nosotros" className="scroll-mt-32 border-t py-16 md:scroll-mt-24 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-2 md:gap-16">
        <ArchPortrait />
        <div>
          <h2 className="text-4xl tracking-tight sm:text-5xl">Sobre nosotros</h2>
          <p className="mt-6 max-w-xl text-xl leading-relaxed whitespace-pre-line sm:text-2xl sm:leading-relaxed">
            {SITE.about || "[Texto sobre el estudio pendiente]"}
          </p>
        </div>
      </div>
    </section>
  );
}
