-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OrganisationType" ADD VALUE 'FOUNDATION';
ALTER TYPE "OrganisationType" ADD VALUE 'MULTILATERAL';
ALTER TYPE "OrganisationType" ADD VALUE 'BILATERAL';
ALTER TYPE "OrganisationType" ADD VALUE 'DEVELOPMENT_AGENCY';
ALTER TYPE "OrganisationType" ADD VALUE 'UNIVERSITY';
ALTER TYPE "OrganisationType" ADD VALUE 'RESEARCH_INSTITUTION';
ALTER TYPE "OrganisationType" ADD VALUE 'IMPACT_INVESTOR';
