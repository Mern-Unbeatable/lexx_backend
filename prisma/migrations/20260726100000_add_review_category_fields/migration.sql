-- AlterTable
ALTER TABLE "reviews" ADD COLUMN "punctuality" INTEGER;
ALTER TABLE "reviews" ADD COLUMN "friendliness" INTEGER;
ALTER TABLE "reviews" ADD COLUMN "handicapAccuracy" INTEGER;

-- Backfill existing rows from overall rating (no data loss / no reset)
UPDATE "reviews"
SET
  "punctuality" = "rating",
  "friendliness" = "rating",
  "handicapAccuracy" = "rating"
WHERE "punctuality" IS NULL
   OR "friendliness" IS NULL
   OR "handicapAccuracy" IS NULL;

-- Enforce NOT NULL after backfill
ALTER TABLE "reviews" ALTER COLUMN "punctuality" SET NOT NULL;
ALTER TABLE "reviews" ALTER COLUMN "friendliness" SET NOT NULL;
ALTER TABLE "reviews" ALTER COLUMN "handicapAccuracy" SET NOT NULL;
