-- CreateEnum
CREATE TYPE "OrganisationClaimStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "OrganisationClaimRequest" (
    "id" UUID NOT NULL,
    "organisationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "workEmail" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "status" "OrganisationClaimStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNotes" TEXT,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganisationClaimRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrganisationClaimRequest_status_createdAt_idx" ON "OrganisationClaimRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "OrganisationClaimRequest_organisationId_status_idx" ON "OrganisationClaimRequest"("organisationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "OrganisationClaimRequest_organisationId_userId_key" ON "OrganisationClaimRequest"("organisationId", "userId");

-- AddForeignKey
ALTER TABLE "OrganisationClaimRequest" ADD CONSTRAINT "OrganisationClaimRequest_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganisationClaimRequest" ADD CONSTRAINT "OrganisationClaimRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
