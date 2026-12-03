-- CreateEnum
CREATE TYPE "FundingOpportunityStatus" AS ENUM ('DRAFT', 'UPCOMING', 'OPEN', 'CLOSED', 'CANCELLED');

-- CreateTable
CREATE TABLE "FundingOpportunity" (
    "id" UUID NOT NULL,
    "organisationId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "fundingType" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amountMin" DECIMAL(16,2),
    "amountMax" DECIMAL(16,2),
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "country" TEXT,
    "eligibility" TEXT,
    "applicationUrl" TEXT,
    "sourceUrl" TEXT,
    "deadline" TIMESTAMP(3),
    "startDate" TIMESTAMP(3),
    "status" "FundingOpportunityStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FundingOpportunity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FundingOpportunity_status_deadline_idx" ON "FundingOpportunity"("status", "deadline");

-- CreateIndex
CREATE INDEX "FundingOpportunity_organisationId_status_idx" ON "FundingOpportunity"("organisationId", "status");

-- CreateIndex
CREATE INDEX "FundingOpportunity_category_idx" ON "FundingOpportunity"("category");

-- CreateIndex
CREATE INDEX "FundingOpportunity_country_idx" ON "FundingOpportunity"("country");

-- AddForeignKey
ALTER TABLE "FundingOpportunity" ADD CONSTRAINT "FundingOpportunity_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
