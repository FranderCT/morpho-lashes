import { sendMail } from "./brevo";
import {
  bookingConfirmedTemplate,
  loyaltyTemplate,
  newBookingTemplate,
  thankYouTemplate,
  welcomeTemplate,
  type BookingDetails,
} from "./templates";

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

export function sendBookingConfirmedEmail(recipient: Recipient, booking: BookingDetails) {
  return send(recipient, bookingConfirmedTemplate(firstName(recipient), booking));
}

export function sendNewBookingEmail(recipient: Recipient, booking: BookingDetails) {
  return send(recipient, newBookingTemplate(booking));
}

export function sendThankYouEmail(recipient: Recipient) {
  return send(recipient, thankYouTemplate(firstName(recipient)));
}
