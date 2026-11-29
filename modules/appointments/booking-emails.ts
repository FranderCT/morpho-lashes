import { after } from "next/server";
import { listStaff } from "@/app/api/users/repository";
import { longDateFormatter, timeFormatter } from "@/lib/format-date";
import { prisma } from "@/lib/prisma";
import { sendBookingConfirmedEmail, sendNewBookingEmail } from "@/modules/mail/service";

/**
 * Correos de una cita recién agendada: confirmación a la clienta y aviso a cada super admin y admin.
 * Salen después de responder: un fallo de correo nunca afecta la reserva.
 */
export function sendBookingEmails(idSlot: string) {
  after(async () => {
    try {
      const [slot, staff] = await Promise.all([
        prisma.appointmentSlot.findUnique({
          where: { idSlot },
          include: { service: { select: { name: true } } },
        }),
        listStaff(),
      ]);
      if (!slot?.customerName) return;

      const booking = {
        when: `${longDateFormatter.format(slot.startAt)}, ${timeFormatter.format(slot.startAt)}`,
        service: slot.service?.name ?? null,
        customerName: slot.customerName,
        customerEmail: slot.customerEmail,
        customerPhone: slot.customerPhone,
        notes: slot.notes,
      };

      await Promise.all([
        slot.customerEmail
          ? sendBookingConfirmedEmail({ email: slot.customerEmail, fullName: slot.customerName }, booking)
          : null,
        ...staff.map((member) => sendNewBookingEmail(member, booking)),
      ]);
    } catch (error) {
      console.error("[booking-emails]", error);
    }
  });
}
