-- Lead categories, private notes, and per-lead edits to the page's fixed text.

-- CreateTable
CREATE TABLE "lead_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_categories_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "previews" ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "copy" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "notes" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX "lead_categories_name_key" ON "lead_categories"("name");

-- CreateIndex
CREATE INDEX "previews_categoryId_idx" ON "previews"("categoryId");

-- AddForeignKey
ALTER TABLE "previews" ADD CONSTRAINT "previews_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "lead_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Same rule as every table: closed to the Supabase Data API (see 20260913202608_enable_row_level_security).
ALTER TABLE "lead_categories" ENABLE ROW LEVEL SECURITY;
