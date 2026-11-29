import { sendMail } from "./brevo";
import { loyaltyTemplate, welcomeTemplate } from "./templates";

type Recipient = { email: string; fullName: string | null };

function send(recipient: Recipient, template: { subject: string; html: string; text: string }) {
  return sendMail({
    to: { email: recipient.email, name: recipient.fullName ?? undefined },
    ...template,
  });
}

const firstName = (recipient: Recipient) => recipient.fullName?.trim().split(/\s+/)[0] ?? null;

export function sendWelcomeEmail(recipient: Recipient) {
  return send(recipient, welcomeTemplate(firstName(recipient)));
}

export function sendLoyaltyEmail(recipient: Recipient, discountPercent: number) {
  return send(recipient, loyaltyTemplate(firstName(recipient), discountPercent));
}
