-- CreateEnum
CREATE TYPE "PreviewEventType" AS ENUM ('CTA_CLICK', 'SITE_INTERACTION', 'SITE_CLICK', 'DIVIDER_MOVE', 'VIEWPORT_SWITCH');

-- CreateEnum
CREATE TYPE "CompareSide" AS ENUM ('BEFORE', 'AFTER');

-- AlterTable
ALTER TABLE "preview_views" ADD COLUMN     "activeMs" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "device" TEXT,
ADD COLUMN     "lastSeenAt" TIMESTAMP(3),
ADD COLUMN     "maxScrollPct" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "previews" ADD COLUMN     "rebuildHasSnippet" BOOLEAN;

-- CreateTable
CREATE TABLE "preview_events" (
    "id" TEXT NOT NULL,
    "previewId" TEXT NOT NULL,
    "viewId" TEXT NOT NULL,
    "type" "PreviewEventType" NOT NULL,
    "side" "CompareSide",
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "preview_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "preview_events_previewId_type_createdAt_idx" ON "preview_events"("previewId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "preview_events_viewId_idx" ON "preview_events"("viewId");

-- AddForeignKey
ALTER TABLE "preview_events" ADD CONSTRAINT "preview_events_previewId_fkey" FOREIGN KEY ("previewId") REFERENCES "previews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_events" ADD CONSTRAINT "preview_events_viewId_fkey" FOREIGN KEY ("viewId") REFERENCES "preview_views"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Same rule as every table: closed to the Supabase Data API (see 20260913202608_enable_row_level_security).
ALTER TABLE "preview_events" ENABLE ROW LEVEL SECURITY;
