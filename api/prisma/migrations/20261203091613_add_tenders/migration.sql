-- CreateEnum
CREATE TYPE "TenderStatus" AS ENUM ('DRAFT', 'UPCOMING', 'OPEN', 'CLOSED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Tender" (
    "id" UUID NOT NULL,
    "organisationId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "procurementType" TEXT NOT NULL,
    "referenceNumber" TEXT,
    "country" TEXT,
    "eligibility" TEXT,
    "estimatedValue" DECIMAL(16,2),
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "issueDate" TIMESTAMP(3),
    "deadline" TIMESTAMP(3),
    "documentUrl" TEXT,
    "submissionUrl" TEXT,
    "contactInstructions" TEXT,
    "status" "TenderStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tender_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Tender_status_deadline_idx" ON "Tender"("status", "deadline");

-- CreateIndex
CREATE INDEX "Tender_organisationId_status_idx" ON "Tender"("organisationId", "status");

-- CreateIndex
CREATE INDEX "Tender_category_idx" ON "Tender"("category");

-- CreateIndex
CREATE INDEX "Tender_country_idx" ON "Tender"("country");

-- AddForeignKey
ALTER TABLE "Tender" ADD CONSTRAINT "Tender_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
