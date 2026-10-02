"use client";

import "./globals.css";

/**
 * Last resort: replaces the root layout when the layout itself fails, so it brings its own html and body
 * and uses only the token variables from globals.css.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" data-theme="brand" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-page px-4 text-center text-t1 antialiased">
        <div className="flex max-w-[42ch] flex-col items-center gap-3">
          <div className="text-[15px] font-medium">Something went wrong</div>
          <div className="text-[13px] text-t-muted">
            Reload the page. If it keeps happening, tell us what you were doing.
            {error.digest ? <span className="mt-2 block">Reference: {error.digest}</span> : null}
          </div>
          <button type="button" className="ev-btn ev-btn--secondary ev-btn--sm" onClick={reset}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
