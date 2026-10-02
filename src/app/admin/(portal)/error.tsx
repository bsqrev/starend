"use client";

import ErrorState from "@/components/error-state";

/** Inside the portal layout, so the shell and navigation stay on screen. */
export default function PortalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} home={{ href: "/admin", label: "Dashboard" }} />;
}
