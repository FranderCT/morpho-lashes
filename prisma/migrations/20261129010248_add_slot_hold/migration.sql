-- AlterTable
ALTER TABLE "appointment_slots" ADD COLUMN     "heldById" TEXT,
ADD COLUMN     "holdExpiresAt" TIMESTAMP(3);
