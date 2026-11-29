-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'SINPE', 'CARD', 'TRANSFER');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('PAID', 'VOIDED');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "loyaltyNotifiedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "invoices" (
    "idInvoice" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "idCustomer" TEXT,
    "customerName" TEXT,
    "subtotalCents" INTEGER NOT NULL,
    "discountPercent" INTEGER NOT NULL DEFAULT 0,
    "discountCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paymentReference" TEXT,
    "notes" TEXT,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'PAID',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("idInvoice")
);

-- CreateTable
CREATE TABLE "invoice_items" (
    "idItem" TEXT NOT NULL,
    "idInvoice" TEXT NOT NULL,
    "idService" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,

    CONSTRAINT "invoice_items_pkey" PRIMARY KEY ("idItem")
);

-- CreateTable
CREATE TABLE "studio_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "loyaltyThreshold" INTEGER NOT NULL DEFAULT 4,
    "loyaltyDiscountPercent" INTEGER NOT NULL DEFAULT 10,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "studio_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoices_number_key" ON "invoices"("number");

-- CreateIndex
CREATE INDEX "invoices_idCustomer_idx" ON "invoices"("idCustomer");

-- CreateIndex
CREATE INDEX "invoices_createdAt_idx" ON "invoices"("createdAt");

-- CreateIndex
CREATE INDEX "invoice_items_idInvoice_idx" ON "invoice_items"("idInvoice");

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_idCustomer_fkey" FOREIGN KEY ("idCustomer") REFERENCES "users"("idUser") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_items" ADD CONSTRAINT "invoice_items_idInvoice_fkey" FOREIGN KEY ("idInvoice") REFERENCES "invoices"("idInvoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_items" ADD CONSTRAINT "invoice_items_idService_fkey" FOREIGN KEY ("idService") REFERENCES "service_types"("idService") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Misma política que el resto: RLS sin políticas bloquea la Data API de Supabase; Prisma (dueño) no se ve afectado.
ALTER TABLE "invoices" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "invoice_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "studio_settings" ENABLE ROW LEVEL SECURITY;
