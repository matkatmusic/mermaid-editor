import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildViewerBundle } from "../../source/app/server.ts";

const SERVER_MODULE_PATH = join(import.meta.dirname, "..", "..", "source", "app", "server.ts");

// Each server start builds the bundle again while pages of other servers read it.
test("test_a_reader_gets_only_full_viewer_bundles_while_the_bundle_is_built_again", { timeout: 120_000 }, async () => {
    // Step: one full bundle in its own folder, served over HTTP as the page gets viewer.js.
    const bundlePath = join(mkdtempSync(join(tmpdir(), "viewer-bundle-")), "viewer.js");
    buildViewerBundle(bundlePath);
    const fullLength = statSync(bundlePath).size;
    using server = Bun.serve({ port: 0, fetch: () => new Response(Bun.file(bundlePath)) });
    // Step: a second process builds the bundle 200 times.
    const buildScript = `import { buildViewerBundle } from ${JSON.stringify(SERVER_MODULE_PATH)}; for (let i = 0; i < 200; i++) buildViewerBundle(${JSON.stringify(bundlePath)});`;
    const builder = Bun.spawn(["bun", "-e", buildScript]);
    // Step: four loops read the bundle while the builds run, and keep each reply that is not a full bundle.
    let isBuilding = true;
    let replyCount = 0;
    const wrongReplies: (number | string)[] = [];
    async function readBundleWhileBuilding() {
        while (isBuilding) {
            const replyLength = await fetch(`http://localhost:${server.port}`, { signal: AbortSignal.timeout(5000) })
                .then((response) => response.arrayBuffer())
                .then((body) => body.byteLength, (error: Error) => error.name);
            replyCount++;
            if (replyLength !== fullLength)
                wrongReplies.push(replyLength);
        }
    }
    const readers = [readBundleWhileBuilding(), readBundleWhileBuilding(), readBundleWhileBuilding(), readBundleWhileBuilding()];
    const builderExitCode = await builder.exited;
    isBuilding = false;
    await Promise.all(readers);
    console.log("replies", replyCount, "not full", wrongReplies.length);
    assert.equal(builderExitCode, 0);
    assert.deepEqual(wrongReplies, []);
});
