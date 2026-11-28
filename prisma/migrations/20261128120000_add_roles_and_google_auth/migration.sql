-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'CLIENT');

-- AlterTable
ALTER TABLE "appointment_slots" ADD COLUMN     "idCustomer" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatarUrl" TEXT,
ADD COLUMN     "fullName" TEXT,
ADD COLUMN     "googleId" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'CLIENT',
ALTER COLUMN "passwordHash" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "appointment_slots_idCustomer_idx" ON "appointment_slots"("idCustomer");

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- AddForeignKey
ALTER TABLE "appointment_slots" ADD CONSTRAINT "appointment_slots_idCustomer_fkey" FOREIGN KEY ("idCustomer") REFERENCES "users"("idUser") ON DELETE SET NULL ON UPDATE CASCADE;


-- Los usuarios existentes eran administradores del dashboard: conservan acceso total.
UPDATE "users" SET "role" = 'SUPER_ADMIN';
