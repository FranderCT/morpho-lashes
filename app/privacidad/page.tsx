import type { Metadata } from "next";
import { PRODUCT_NAME } from "@/components/brand-mark";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Qué datos personales usa Morpho Lash, para qué y cómo puedes pedir que se corrijan o eliminen.",
};

/** Cambiar al modificar el texto. */
const UPDATED_AT = "28 de noviembre de 2026";

const LINK = "underline underline-offset-4";
const LIST = "list-disc space-y-2 pl-6";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}

/*
 * Este texto describe lo que hace la aplicación. Si cambian los datos que se piden, las cookies
 * o los proveedores, hay que actualizarlo. Google exige esta página para publicar el inicio de sesión.
 */
export default function PrivacidadPage() {
  const whatsappUrl = `https://wa.me/${SITE.whatsapp.replace(/\D/g, "")}`;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />

      <main className="mx-auto w-full max-w-[84rem] flex-1 px-6 pt-6 pb-16 md:pb-24 lg:px-12">
        <PageBreadcrumb home={{ label: "Inicio", href: "/" }} items={[{ label: "Política de privacidad" }]} />

        <article className="mt-6 flex max-w-3xl flex-col gap-10 text-lg leading-relaxed">
          <header>
            <h1 className="text-4xl tracking-tight sm:text-5xl">Política de privacidad</h1>
            <p className="mt-3 text-base">Última actualización: {UPDATED_AT}</p>
          </header>

          <Section title="Quiénes somos">
            <p>
              {PRODUCT_NAME} es un estudio de pestañas ubicado en {SITE.address}. Somos responsables de los datos
              personales que nos das en este sitio. Los tratamos según la Ley N.° 8968 de Protección de la Persona
              frente al Tratamiento de sus Datos Personales de Costa Rica.
            </p>
          </Section>

          <Section title="Qué datos usamos">
            <ul className={LIST}>
              <li>
                <strong>Al iniciar sesión con Google:</strong> tu nombre, tu correo electrónico, tu foto de perfil y el
                identificador de tu cuenta de Google. No recibimos tu contraseña ni accedemos a tu Gmail, contactos,
                calendario o archivos.
              </li>
              <li>
                <strong>Al reservar una cita:</strong> tu nombre, tu correo, tu número de WhatsApp o teléfono, y el
                horario y servicio reservados, y las notas que quieras dejar.
              </li>
            </ul>
          </Section>

          <Section title="Para qué los usamos">
            <ul className={LIST}>
              <li>Crear tu cuenta y reconocerte cuando vuelves.</li>
              <li>Registrar, confirmar y administrar tus citas.</li>
              <li>Comunicarnos contigo sobre tus citas.</li>
            </ul>
            <p>
              No vendemos tus datos ni los usamos para publicidad. La información que recibimos de Google se usa
              únicamente para los fines de esta lista.
            </p>
          </Section>

          <Section title="Quién puede verlos">
            <p>
              El equipo del estudio. También los proveedores que hacen funcionar el sitio (alojamiento y base de datos
              en la nube), que pueden estar fuera de Costa Rica y solo los tratan para prestarnos ese servicio. Fuera de
              eso, solo los entregamos si la ley nos obliga.
            </p>
          </Section>

          <Section title="Cookies">
            <p>Usamos solo lo necesario para que el sitio funcione, sin cookies de publicidad ni de analítica:</p>
            <ul className={LIST}>
              <li>Una cookie que mantiene tu sesión iniciada durante 7 días.</li>
              <li>Una cookie temporal, de 10 minutos, que protege el inicio de sesión con Google.</li>
              <li>Un dato en tu navegador para no repetir la invitación a iniciar sesión durante tu visita.</li>
            </ul>
          </Section>

          <Section title="Cuánto tiempo los guardamos">
            <p>Mientras tengas tu cuenta o los necesitemos para atender tus citas, o hasta que pidas eliminarlos.</p>
          </Section>

          <Section title="Tus derechos">
            <p>
              Puedes pedir ver tus datos, corregirlos, eliminarlos o retirar tu consentimiento. Escríbenos por{" "}
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className={LINK}>
                WhatsApp al {SITE.whatsapp}
              </a>{" "}
              y responderemos en un máximo de cinco días hábiles. Si consideras que no atendimos tu solicitud, puedes
              acudir a la Agencia de Protección de Datos de los Habitantes (PRODHAB).
            </p>
            <p>
              También puedes quitar el acceso de este sitio desde tu{" "}
              <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer" className={LINK}>
                cuenta de Google
              </a>
              .
            </p>
          </Section>

          <Section title="Cambios a esta política">
            <p>Si cambiamos esta política, publicaremos la nueva versión en esta página con su fecha.</p>
          </Section>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
