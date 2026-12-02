-- AlterTable
ALTER TABLE "Organisation" ADD COLUMN     "isDirectoryListed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sourceUrl" TEXT;
