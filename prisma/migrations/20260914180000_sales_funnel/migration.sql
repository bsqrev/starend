-- Scorecard and brand comparison per lead, time per section and returning visitors on
-- visits, section-view and FAQ events, and the shared pitch library.
--
-- ADD VALUE runs inside the migration's transaction, which Postgres 12+ allows as long as
-- the new values aren't used in the same transaction (nothing here uses them).

ALTER TYPE "PreviewEventType" ADD VALUE 'SECTION_VIEW';
ALTER TYPE "PreviewEventType" ADD VALUE 'FAQ_OPEN';

-- AlterTable
ALTER TABLE "previews" ADD COLUMN     "brand" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "scorecard" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "scorecardNote" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "preview_views" ADD COLUMN     "lastSection" TEXT,
ADD COLUMN     "sectionMs" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "visitorId" TEXT;

-- CreateTable
CREATE TABLE "pitch_library" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "content" JSONB NOT NULL,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pitch_library_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "preview_views_previewId_visitorId_idx" ON "preview_views"("previewId", "visitorId");


-- Same rule as every table: closed to the Supabase Data API (see 20260913202608_enable_row_level_security).
ALTER TABLE "pitch_library" ENABLE ROW LEVEL SECURITY;
