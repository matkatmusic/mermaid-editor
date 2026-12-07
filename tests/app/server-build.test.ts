/* eslint-disable check-file/filename-naming-convention -- the filename matches the server-build source it tests, and a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
// import { existsSync, rmSync } from "node:fs";
// import { existsSync, mkdtempSync } from "node:fs";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildViewerBundle } from "../../source/app/serverBuild.ts";

function assertBuildViewerBundleWritesViewerJs() {
    // const viewerBundlePath = join(import.meta.dirname, "..", "..", "source", "app", "viewer.js");
    // // Remove viewer.js so that an old copy cannot pass the test.
    // rmSync(viewerBundlePath, { force: true });
    // A new folder, so that an old copy cannot pass the test and no other run loses its viewer.js.
    const viewerBundlePath = join(mkdtempSync(join(tmpdir(), "viewer-build-")), "viewer.js");
    // Build the viewer bundle.
    // buildViewerBundle();
    buildViewerBundle(viewerBundlePath);
    // Check that viewer.js exists.
    assert.ok(existsSync(viewerBundlePath));
}

test("test_buildViewerBundle_writes_viewer_js", assertBuildViewerBundleWritesViewerJs);

async function assertServerStartCreatesTheViewerBundleThatItServes() {
    // The global setup gives the server of the run a bundle path in a new folder.
    const bundlePath = process.env.SHARED_VIEWER_BUNDLE_PATH!;
    assert.ok(existsSync(bundlePath), `no viewer bundle at ${bundlePath}`);
    // Step: the server serves that file.
    const served = await (await fetch(`http://localhost:${process.env.SHARED_SERVER_PORT}/viewer.js`)).text();
    assert.equal(served, readFileSync(bundlePath, "utf8"));
}

test("test_the_server_start_creates_the_viewer_bundle_that_it_serves", assertServerStartCreatesTheViewerBundleThatItServes);
