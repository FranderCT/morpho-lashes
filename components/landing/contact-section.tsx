import { SITE } from "@/lib/site";

export function ContactSection() {
  const whatsappDigits = SITE.whatsapp.replace(/\D/g, "");
  const items = [
    {
      label: "WhatsApp",
      value: SITE.whatsapp,
      href: whatsappDigits ? `https://wa.me/${whatsappDigits}` : undefined,
    },
    {
      label: "Instagram",
      value: SITE.instagram && `@${SITE.instagram}`,
      href: SITE.instagram ? `https://instagram.com/${SITE.instagram}` : undefined,
    },
    { label: "Dirección", value: SITE.address, href: SITE.mapUrl || undefined },
    { label: "Horario", value: SITE.hours },
  ];

  return (
    <section id="contacto" className="scroll-mt-32 border-t py-16 md:scroll-mt-24 md:py-24">
      <h2 className="text-4xl tracking-tight sm:text-5xl">Contacto</h2>
      <dl className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label}>
            <dt className="text-xl font-semibold">{item.label}</dt>
            <dd className="mt-1 text-lg">
              {item.href ? (
                <a href={item.href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                  {item.value}
                </a>
              ) : (
                item.value || `[${item.label} pendiente]`
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
