-- Scorecard and brand comparison on each preview, visit-level engagement tracking,
-- and the shared pitch library.

-- AlterTable
ALTER TABLE "previews" ADD COLUMN     "brand" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "scorecard" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "scorecardNote" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "preview_visits" (
    "id" TEXT NOT NULL,
    "previewId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activeMs" INTEGER NOT NULL DEFAULT 0,
    "maxScroll" INTEGER NOT NULL DEFAULT 0,
    "lastSection" TEXT,
    "sectionMs" JSONB NOT NULL DEFAULT '{}',
    "device" TEXT NOT NULL DEFAULT 'desktop',
    "referer" TEXT,
    "userAgent" TEXT,

    CONSTRAINT "preview_visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "preview_events" (
    "id" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "previewId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "section" TEXT,
    "label" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "preview_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pitch_library" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "content" JSONB NOT NULL,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pitch_library_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "preview_visits_previewId_startedAt_idx" ON "preview_visits"("previewId", "startedAt");

-- CreateIndex
CREATE INDEX "preview_visits_previewId_visitorId_idx" ON "preview_visits"("previewId", "visitorId");

-- CreateIndex
CREATE INDEX "preview_events_visitId_at_idx" ON "preview_events"("visitId", "at");

-- CreateIndex
CREATE INDEX "preview_events_previewId_type_idx" ON "preview_events"("previewId", "type");

-- AddForeignKey
ALTER TABLE "preview_visits" ADD CONSTRAINT "preview_visits_previewId_fkey" FOREIGN KEY ("previewId") REFERENCES "previews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_events" ADD CONSTRAINT "preview_events_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "preview_visits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Closed to Supabase's Data API, like every other table (see the RLS migration).
ALTER TABLE "preview_visits" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "preview_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pitch_library" ENABLE ROW LEVEL SECURITY;

-- Carry existing opens over as visits with no engagement detail, so open counts don't
-- reset. Each old open becomes its own visitor: they had no browser id.
INSERT INTO "preview_visits" ("id", "previewId", "visitorId", "startedAt", "lastSeenAt", "device", "userAgent")
SELECT
    "id",
    "previewId",
    'legacy-' || "id",
    "openedAt",
    "openedAt",
    CASE
        WHEN "userAgent" ~* '(iPad|Tablet)' OR ("userAgent" ~* 'Android' AND "userAgent" !~* 'Mobile') THEN 'tablet'
        WHEN "userAgent" ~* '(iPhone|iPod|Mobile)' THEN 'phone'
        ELSE 'desktop'
    END,
    "userAgent"
FROM "preview_views";
