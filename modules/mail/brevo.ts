const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

export type Mail = {
  to: { email: string; name?: string };
  subject: string;
  html: string;
  text: string;
};

/**
 * Envía un correo transaccional por la API de Brevo. Nunca lanza: devuelve false si
 * falta la configuración o Brevo rechaza el envío, y lo deja en el log.
 */
export async function sendMail(mail: Mail): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  const from = process.env.MAIL_FROM_EMAIL;
  if (!apiKey || !from) {
    console.warn("[mail] Falta BREVO_API_KEY o MAIL_FROM_EMAIL; no se envió:", mail.subject);
    return false;
  }

  try {
    const response = await fetch(BREVO_URL, {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { email: from, name: process.env.MAIL_FROM_NAME || "Morpho Lash" },
        to: [mail.to],
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("[mail] Brevo respondió", response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("[mail]", error);
    return false;
  }
}
