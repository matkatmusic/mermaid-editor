import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildViewerBundle } from "./server-build.ts";

test("test_buildViewerBundle_leaves_only_the_bundle_in_its_folder", () => {
    // A new folder, so that no old file can pass the test.
    const bundleFolder = mkdtempSync(join(tmpdir(), "viewer-build-"));
    const bundlePath = join(bundleFolder, "viewer.js");
    // Build the viewer bundle.
    buildViewerBundle(bundlePath);
    // The bundle exists and the temporary file was renamed into it.
    assert.ok(existsSync(bundlePath));
    assert.deepEqual(readdirSync(bundleFolder), ["viewer.js"]);
});
