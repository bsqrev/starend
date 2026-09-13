/** The app's own origin, e.g. https://bsq.agency. Domain is still to be decided. */
export function appOrigin(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

export function publicPreviewPath(slug: string): string {
  return `/web/${slug}`;
}

export function publicPreviewUrl(slug: string): string {
  return `${appOrigin()}${publicPreviewPath(slug)}`;
}
