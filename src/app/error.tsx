"use client";

import ErrorState from "@/components/error-state";

export default function RootError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} home={{ href: "https://brandsquare.agency", label: "Brandsquare" }} />;
}
