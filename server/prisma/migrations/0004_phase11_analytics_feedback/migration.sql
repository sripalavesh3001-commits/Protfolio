-- Phase 11 (in progress): visitor analytics + exit feedback. Additive only; no existing table is changed.
-- Privacy: no IP address, user-agent or other personal data is stored. "visitorKey" is a SHA-256 hash of a random anonymous id.

CREATE TABLE "Visitor" (
    "id" TEXT NOT NULL,
    "visitorKey" TEXT NOT NULL,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitCount" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "Visitor_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Visitor_visitorKey_key" ON "Visitor"("visitorKey");

CREATE TABLE "VisitEvent" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "isReturning" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VisitEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "VisitEvent_day_idx" ON "VisitEvent"("day");
CREATE INDEX "VisitEvent_visitorId_day_idx" ON "VisitEvent"("visitorId", "day");
ALTER TABLE "VisitEvent" ADD CONSTRAINT "VisitEvent_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ExitFeedback" (
    "id" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "visitorId" TEXT,
    "response" TEXT NOT NULL,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExitFeedback_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ExitFeedback_response_check" CHECK ("response" IN ('YES', 'NO'))
);
CREATE UNIQUE INDEX "ExitFeedback_number_key" ON "ExitFeedback"("number");
CREATE INDEX "ExitFeedback_createdAt_idx" ON "ExitFeedback"("createdAt");
CREATE INDEX "ExitFeedback_response_createdAt_idx" ON "ExitFeedback"("response", "createdAt");
CREATE INDEX "ExitFeedback_visitorId_idx" ON "ExitFeedback"("visitorId");
ALTER TABLE "ExitFeedback" ADD CONSTRAINT "ExitFeedback_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "Visitor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
