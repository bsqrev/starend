// No test framework, same as the other Brandsquare apps: each suite exports
// [name, fn] pairs, tsc compiles them, node runs this file.
import { tests as embedCheck } from "./tests/embed-check.test";
import { tests as headline } from "./tests/headline.test";
import { tests as passwordValidation } from "./tests/password-validation.test";
import { tests as previewValidation } from "./tests/preview-validation.test";
import { tests as slug } from "./tests/slug.test";
import { tests as temporaryPassword } from "./tests/temporary-password.test";
import { tests as analytics } from "./tests/analytics.test";
import { tests as library } from "./tests/library.test";
import { tests as pageCopy } from "./tests/page-copy.test";
import { tests as visitorGeo } from "./tests/visitor-geo.test";
import { tests as log } from "./tests/log.test";
import { tests as safeFetch } from "./tests/safe-fetch.test";
import { tests as rateLimit } from "./tests/rate-limit.test";
import { tests as retention } from "./tests/retention.test";
import { tests as guards } from "./tests/guards.test";
import { tests as actionInput } from "./tests/action-input.test";
import { tests as secrets } from "./tests/secrets.test";
import { tests as dbConfig } from "./tests/db-config.test";
import { tests as attempt } from "./tests/attempt.test";
import { tests as localDb } from "./tests/local-db.test";
import { tests as signInAudit } from "./tests/sign-in-audit.test";
import { tests as healthCache } from "./tests/health-cache.test";

const suites = {
  slug,
  headline,
  embedCheck,
  previewValidation,
  passwordValidation,
  temporaryPassword,
  analytics,
  pageCopy,
  library,
  visitorGeo,
  log,
  safeFetch,
  rateLimit,
  retention,
  guards,
  actionInput,
  secrets,
  dbConfig,
  attempt,
  localDb,
  signInAudit,
  healthCache,
};

async function main() {
  let failed = 0;
  let passed = 0;
  for (const [suite, tests] of Object.entries(suites) as Array<[string, Array<[string, () => void | Promise<void>]>]>) {
    for (const [name, fn] of tests) {
      try {
        await fn();
        passed++;
        console.log(`  ok    ${suite} › ${name}`);
      } catch (error) {
        failed++;
        console.error(`  FAIL  ${suite} › ${name}\n        ${(error as Error).message}`);
      }
    }
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

void main();
