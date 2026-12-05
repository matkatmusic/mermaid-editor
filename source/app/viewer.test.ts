import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

function test_buildViewerEntryFile_succeeds_with_the_main_guard_turned_on() {
    // A new folder, so that no old file can pass the test.
    const bundleFolder = mkdtempSync(join(tmpdir(), "viewer-entry-"));
    const bundlePath = join(bundleFolder, "viewer.js");
    // The browser has no module object, so the build must turn import.meta.main into true.
    const build = spawnSync("bun", ["build", "source/app/viewer.ts", "--format=iife", "--define", "import.meta.main=true", "--outfile", bundlePath]);
    // The build succeeds and writes the bundle.
    assert.equal(build.status, 0);
    assert.ok(existsSync(bundlePath));
}

test("test_buildViewerEntryFile_succeeds_with_the_main_guard_turned_on", test_buildViewerEntryFile_succeeds_with_the_main_guard_turned_on);
