import { createAuthClient } from "better-auth/react";

// No baseURL: in the browser it defaults to the current origin, which is where
// the /api/auth handler lives.
export const authClient = createAuthClient();
