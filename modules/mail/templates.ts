import { SITE } from "@/lib/site";

/*
 * Correos con la marca Morpho Lash. HTML con tablas y estilos en línea (lo que entienden
 * Gmail, Outlook y Apple Mail). Las mariposas son GIF animados: los clientes de correo no
 * ejecutan el canvas del hero. Se regeneran con `pnpm email:assets`.
 */

const BRAND_MAIN = "#5c3d2e";
const BRAND_SUB = "#8a6450";
const FONT = "'Fredoka', ui-rounded, 'Segoe UI', Arial, sans-serif";
const PUBLIC_URL = "https://morpholash.com";

/** Las imágenes y enlaces de un correo deben ser públicos: localhost no sirve. */
function publicUrl() {
  const url = process.env.MAIL_ASSETS_URL || process.env.APP_URL || PUBLIC_URL;
  return /\/\/(localhost|127\.)/.test(url) ? PUBLIC_URL : url.replace(/\/$/, "");
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

type Content = {
  subject: string;
  /** Texto que se ve junto al asunto en la bandeja. */
  preheader: string;
  title: string;
  paragraphs: string[];
  /** Dato destacado en grande (p. ej. el porcentaje). */
  highlight?: { value: string; caption: string };
  /** Datos en filas «etiqueta: valor» (p. ej. los de una cita). */
  details?: { label: string; value: string }[];
  action?: { label: string; path: string };
};

function render(content: Content) {
  const base = publicUrl();
  const actionUrl = content.action ? `${base}${content.action.path}` : null;
  const whatsappUrl = `https://wa.me/${SITE.whatsapp.replace(/\D/g, "")}`;
  const instagramUrl = `https://instagram.com/${SITE.instagram}`;

  const paragraphs = content.paragraphs
    .map(
      (text) =>
        `<p style="margin:0 0 16px;font-size:16px;line-height:26px;color:#1f1612;">${escapeHtml(text)}</p>`,
    )
    .join("");

  const highlight = content.highlight
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
         <tr><td align="center" style="border:1px solid #e8ddd6;border-radius:20px;padding:22px 16px;">
           <div style="font-size:52px;line-height:56px;font-weight:600;color:${BRAND_MAIN};">${escapeHtml(content.highlight.value)}</div>
           <div style="font-size:14px;line-height:22px;color:${BRAND_SUB};">${escapeHtml(content.highlight.caption)}</div>
         </td></tr>
       </table>`
    : "";

  const details = content.details?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;border:1px solid #e8ddd6;border-radius:20px;border-collapse:separate;">
         <tr><td style="padding:8px 20px;">
           <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${content.details
             .map(
               ({ label, value }, index) =>
                 `<tr><td align="left" style="padding:12px 0;text-align:left;${index ? "border-top:1px solid #efe6e0;" : ""}">
                    <div style="font-size:13px;line-height:18px;color:${BRAND_SUB};">${escapeHtml(label)}</div>
                    <div style="font-size:16px;line-height:24px;color:#1f1612;word-break:break-word;">${escapeHtml(value)}</div>
                  </td></tr>`,
             )
             .join("")}</table>
         </td></tr>
       </table>`
    : "";

  const button = content.action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px auto 8px;">
          <tr><td align="center" style="border-radius:999px;background-color:${BRAND_MAIN};">
            <a href="${actionUrl}" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:999px;">${escapeHtml(content.action.label)}</a>
          </td></tr>
        </table>`
    : "";

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(content.subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background-color:#f6f1ee;font-family:${FONT};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f6f1ee;">
  <tr><td align="center" style="padding:24px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:24px;overflow:hidden;font-family:${FONT};">
      <tr><td>
        <a href="${base}" style="text-decoration:none;"><img src="${base}/email/hero.gif" width="600" alt="Morpho Lash" style="display:block;width:100%;height:auto;border:0;color:${BRAND_MAIN};font-size:28px;text-align:center;"></a>
      </td></tr>
      <tr><td align="center" style="padding:8px 40px 8px;text-align:center;">
        <h1 style="margin:0 0 16px;font-size:30px;line-height:38px;font-weight:500;color:${BRAND_MAIN};">${escapeHtml(content.title)}</h1>
        ${paragraphs}
        ${highlight}
        ${details}
        ${button}
      </td></tr>
      <tr><td>
        <img src="${base}/email/butterflies.gif" width="600" alt="" style="display:block;width:100%;height:auto;border:0;">
      </td></tr>
      <tr><td align="center" style="padding:20px 32px 28px;border-top:1px solid #efe6e0;font-size:13px;line-height:22px;color:${BRAND_SUB};text-align:center;">
        <a href="${whatsappUrl}" style="color:${BRAND_MAIN};text-decoration:none;font-weight:500;">WhatsApp ${escapeHtml(SITE.whatsapp)}</a>
        &nbsp;·&nbsp;
        <a href="${instagramUrl}" style="color:${BRAND_MAIN};text-decoration:none;font-weight:500;">@${escapeHtml(SITE.instagram)}</a>
        <br><a href="${SITE.mapUrl.replace(/&/g, "&amp;")}" style="color:${BRAND_SUB};text-decoration:none;">${escapeHtml(SITE.address)}</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    content.title,
    ...content.paragraphs,
    content.highlight ? `${content.highlight.value} ${content.highlight.caption}` : null,
    content.details?.map(({ label, value }) => `${label}: ${value}`).join("\n"),
    content.action ? `${content.action.label}: ${actionUrl}` : null,
    `WhatsApp ${SITE.whatsapp} · Instagram @${SITE.instagram} · ${SITE.address}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject: content.subject, html, text };
}

export function welcomeTemplate(name: string | null) {
  return render({
    subject: "Te damos la bienvenida a Morpho Lash",
    preheader: "Tu cuenta está lista. Agenda tu cita de pestañas cuando quieras.",
    title: name ? `¡Hola, ${name}!` : "¡Hola!",
    paragraphs: [
      "Qué alegría tenerte en Morpho Lash. Tu cuenta ya está lista.",
      "Desde la página puedes ver los horarios disponibles y reservar tu cita de pestañas en un par de toques.",
    ],
    action: { label: "Agendar mi cita", path: "/agendar" },
  });
}

export function loyaltyTemplate(name: string | null, discountPercent: number) {
  return render({
    subject: `Ya tienes ${discountPercent}% de descuento en tus próximas citas`,
    preheader: "Gracias por volver: desde ahora tienes un precio especial.",
    title: name ? `¡Gracias, ${name}!` : "¡Gracias por volver!",
    paragraphs: ["Por tu fidelidad, desde tu próxima visita tienes un descuento en Morpho Lash."],
    highlight: { value: `${discountPercent}%`, caption: "de descuento en tus próximas citas" },
    action: { label: "Agendar mi cita", path: "/agendar" },
  });
}

export type BookingDetails = {
  /** Fecha y hora ya formateadas en hora de Costa Rica. */
  when: string;
  service: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  notes: string | null;
};

/** Para la clienta: su cita quedó confirmada. */
export function bookingConfirmedTemplate(name: string | null, booking: BookingDetails) {
  return render({
    subject: `Tu cita está confirmada: ${booking.when}`,
    preheader: "Te esperamos en Morpho Lash.",
    title: name ? `¡Listo, ${name}!` : "¡Listo!",
    paragraphs: ["Tu cita está confirmada. Estos son los datos:"],
    details: [
      { label: "Fecha y hora", value: booking.when },
      { label: "Servicio", value: booking.service ?? "Por acordar por WhatsApp" },
      { label: "Lugar", value: SITE.address },
    ],
    action: { label: "Ver horarios", path: "/agendar" },
  });
}

/** Para el equipo (super admin y admin): alguien agendó. */
export function newBookingTemplate(booking: BookingDetails) {
  const optional = (label: string, value: string | null) => (value ? [{ label, value }] : []);
  return render({
    subject: `Nueva cita: ${booking.customerName.replace(/\s+/g, " ")}, ${booking.when}`,
    preheader: `${booking.customerName} agendó una cita.`,
    title: "Nueva cita agendada",
    paragraphs: [`${booking.customerName} acaba de agendar.`],
    details: [
      { label: "Fecha y hora", value: booking.when },
      { label: "Servicio", value: booking.service ?? "Sin elegir" },
      { label: "Clienta", value: booking.customerName },
      ...optional("Teléfono", booking.customerPhone),
      ...optional("Correo", booking.customerEmail),
      ...optional("Notas", booking.notes),
    ],
    action: { label: "Ver en el panel", path: "/dashboard/appointments" },
  });
}

/** Después de facturar: solo agradecer, sin montos ni detalles. */
export function thankYouTemplate(name: string | null) {
  return render({
    subject: "¡Gracias por tu visita!",
    preheader: "Esperamos verte pronto.",
    title: name ? `¡Gracias, ${name}!` : "¡Gracias!",
    paragraphs: ["Gracias por visitarnos y confiar en Morpho Lash.", "Esperamos que vuelvas pronto."],
  });
}
