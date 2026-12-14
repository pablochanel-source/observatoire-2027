-- Sondages, import 2022 (décisions de Pablo du 14/12/2026, SUIVI.md §1) : commanditaire absent de la source = vide (« Non communiqué » à l'écran) ;
-- population à laquelle se rapporte l'échantillon publié (« Inscrits sur les listes électorales », « Certains d'aller voter »…).
-- AlterTable
ALTER TABLE "Poll" ADD COLUMN     "samplePopulation" TEXT,
ALTER COLUMN "sponsor" DROP NOT NULL;

