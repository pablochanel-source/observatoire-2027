-- CreateEnum
CREATE TYPE "PoliticalFamily" AS ENUM ('EXTREME_GAUCHE', 'GAUCHE', 'ECOLOGISTE', 'CENTRE', 'DROITE', 'EXTREME_DROITE', 'SANS_ETIQUETTE');

-- AlterTable
ALTER TABLE "Candidate" ADD COLUMN     "partySourceUrl" TEXT,
ADD COLUMN     "politicalFamily" "PoliticalFamily",
ADD COLUMN     "politicalNuance" TEXT,
ADD COLUMN     "politicalNuanceSourceUrl" TEXT;

