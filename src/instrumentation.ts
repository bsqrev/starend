import type { Instrumentation } from "next";

/**
 * Every unhandled server error (page render, route handler, server action) passes through here.
 * It logs what is needed to find the request, never headers, cookies or bodies. `digest` matches the
 * reference an admin sees on the error screen.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { log } = await import("./lib/log");
  const err = error as Error & { digest?: string };
  log.error("request.error", {
    error: err,
    digest: err.digest,
    method: request.method,
    path: request.path.split("?")[0],
    routePath: context.routePath,
    routeType: context.routeType,
    renderSource: context.renderSource,
  });
};
