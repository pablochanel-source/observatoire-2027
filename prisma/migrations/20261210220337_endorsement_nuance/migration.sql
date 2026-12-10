-- AlterTable
ALTER TABLE "Endorsement" ADD COLUMN     "nuance" TEXT,
ADD COLUMN     "nuanceElection" TEXT,
ADD COLUMN     "nuancePublishedAt" TIMESTAMP(3),
ADD COLUMN     "nuanceSourceUrl" TEXT;

