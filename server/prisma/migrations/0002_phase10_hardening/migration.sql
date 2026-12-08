-- Phase 10: contact notification tracking + database-level guard for the resume "current" rule.

-- AlterTable
ALTER TABLE "ContactMessage" ADD COLUMN     "notifiedAt" TIMESTAMP(3),
ADD COLUMN     "notifyStatus" TEXT NOT NULL DEFAULT 'none';

-- At most ONE current resume, enforced by PostgreSQL itself (even for concurrent requests).
-- Prisma cannot express partial indexes in schema.prisma, so this index lives only in SQL; do not drop it.
CREATE UNIQUE INDEX "ResumeVersion_single_current_idx" ON "ResumeVersion" ("isCurrent") WHERE "isCurrent" = true;
