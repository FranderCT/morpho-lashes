-- AlterTable
ALTER TABLE "appointment_slots" ADD COLUMN     "customerEmail" TEXT,
ADD COLUMN     "idService" TEXT;

-- CreateTable
CREATE TABLE "service_types" (
    "idService" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "service_types_pkey" PRIMARY KEY ("idService")
);

-- AddForeignKey
ALTER TABLE "appointment_slots" ADD CONSTRAINT "appointment_slots_idService_fkey" FOREIGN KEY ("idService") REFERENCES "service_types"("idService") ON DELETE SET NULL ON UPDATE CASCADE;
