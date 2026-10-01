import { cache } from "react";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import PreviewPage from "@/components/preview/preview-page";
import tokens from "../../../../design-system/evacor/tokens.json";
import { getLibrary } from "@/lib/library.server";
import { prisma } from "@/lib/prisma";
import { toPreviewModel } from "@/lib/preview-model";
import { isValidSlug } from "@/lib/slug";

// Published from the portal without a redeploy, so always read the database.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

// Phone browsers tint their toolbar to match the page. A meta tag can't read a CSS variable, so it takes the
// Brand theme's page colour from the design system's own token file rather than a literal.
export const viewport: Viewport = { themeColor: tokens.brand.page };

const getPublishedPreview = cache(async (slug: string) => {
  if (!isValidSlug(slug)) return null;
  return prisma.preview.findFirst({ where: { slug, status: "PUBLISHED" } });
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const preview = await getPublishedPreview(slug);
  if (!preview) return {};
  return {
    title: `${preview.company}: a second look at your website`,
    description: "A side-by-side look at your current site and a proposed rebuild.",
    robots: { index: false, follow: false },
  };
}

export default async function PublicPreviewPage({ params }: Params) {
  const { slug } = await params;
  const preview = await getPublishedPreview(slug);
  if (!preview) notFound();

  const library = await getLibrary();
  return <PreviewPage model={toPreviewModel(preview, library, { showSamples: false })} track />;
}
