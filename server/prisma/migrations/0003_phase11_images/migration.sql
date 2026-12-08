-- Phase 11 (in progress): image support for Skills, Projects and Certificates.
-- Additive only: existing rows keep working (new columns are nullable or default to an empty list).
ALTER TABLE "Skill" ADD COLUMN "imageUrl" TEXT, ADD COLUMN "imageAlt" TEXT;
ALTER TABLE "Project" ADD COLUMN "images" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "Certification" ADD COLUMN "images" JSONB NOT NULL DEFAULT '[]';
