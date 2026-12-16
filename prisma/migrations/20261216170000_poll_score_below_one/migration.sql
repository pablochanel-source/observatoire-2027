-- Sondages 2027 (décision de Pablo du 16/12/2026, option A) : score publié « < 1 » ou « - », enregistré à 0 et affiché « < 1 % ».
-- AlterTable
ALTER TABLE "PollScore" ADD COLUMN     "belowOne" BOOLEAN NOT NULL DEFAULT false;
