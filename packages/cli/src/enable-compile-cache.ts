import * as nodeModule from "node:module";
import { isCI } from "ci-info";

// This package's @types/node targets Node 18, which predates the API.
const { enableCompileCache } = nodeModule as {
  enableCompileCache?: () => unknown;
};

// Keeps V8's compiled code for the ~20 MB CLI bundle on disk, so later runs on
// the same machine skip recompiling it. The run that writes the cache is
// slower, so it stays off in CI, where the cache usually goes away with the
// container and is never read; setting NODE_COMPILE_CACHE there turns it on.
//
// No argument, so Node's own env vars and default folder apply. The API exists
// from Node 22.1 and reports failures, such as an unwritable tmpdir, as a
// status; the try only guards against anything else stopping the CLI.
if (!isCI && typeof enableCompileCache === "function") {
  try {
    enableCompileCache();
  } catch {
    // The cache only saves time.
  }
}
