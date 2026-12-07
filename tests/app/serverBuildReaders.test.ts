import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildViewerBundle } from "../../source/app/serverBuild.ts";

interface ReaderResults {
    isBuilding: boolean;
    replyCount: number;
    wrongReplies: (number | string)[];
}

function getServerModulePath(): string {
    return join(import.meta.dirname, "..", "..", "source", "app", "serverBuild.ts");
}

function createBundleServer(bundlePath: string) {
    function sendBundleResponse() {
        return new Response(Bun.file(bundlePath));
    }
    return Bun.serve({ port: 0, fetch: sendBundleResponse });
}

function spawnRepeatedBundleBuilds(bundlePath: string) {
    const serverModulePath = JSON.stringify(getServerModulePath());
    const buildScript = `import { buildViewerBundle } from ${serverModulePath}; for (let i = 0; i < 200; i++) buildViewerBundle(${JSON.stringify(bundlePath)});`;
    return Bun.spawn(["bun", "-e", buildScript]);
}

async function fetchReplyLength(port: number): Promise<number | string> {
    try {
        const response = await fetch(`http://localhost:${port}`, { signal: AbortSignal.timeout(5000) });
        const body = await response.arrayBuffer();
        return body.byteLength;
    }
    catch (error) {
        return (error as Error).name;
    }
}

async function readBundleWhileBuilding(port: number, fullLength: number, results: ReaderResults) {
    while (results.isBuilding) {
        const replyLength = await fetchReplyLength(port);
        results.replyCount++;
        if (replyLength !== fullLength)
            results.wrongReplies.push(replyLength);
    }
}

function buildFullBundleInOwnFolder(): string {
    const bundlePath = join(mkdtempSync(join(tmpdir(), "viewer-bundle-")), "viewer.js");
    buildViewerBundle(bundlePath);
    return bundlePath;
}

async function assertReadersGetOnlyFullViewerBundlesWhileBuilding() {
    // Step: one full bundle in its own folder, served over HTTP as the page gets viewer.js.
    const bundlePath = buildFullBundleInOwnFolder();
    const fullLength = statSync(bundlePath).size;
    using server = createBundleServer(bundlePath);
    // Step: a second process builds the bundle 200 times.
    const builder = spawnRepeatedBundleBuilds(bundlePath);
    // Step: four loops read the bundle during the builds and keep each wrong reply.
    const results: ReaderResults = { isBuilding: true, replyCount: 0, wrongReplies: [] };
    const port = server.port!;
    const readers = [readBundleWhileBuilding(port, fullLength, results), readBundleWhileBuilding(port, fullLength, results), readBundleWhileBuilding(port, fullLength, results), readBundleWhileBuilding(port, fullLength, results)];
    const builderExitCode = await builder.exited;
    results.isBuilding = false;
    await Promise.all(readers);
    console.log("replies", results.replyCount, "not full", results.wrongReplies.length);
    assert.equal(builderExitCode, 0);
    assert.deepEqual(results.wrongReplies, []);
}

// Each server start builds the bundle again while pages of other servers read it.
test("test_a_reader_gets_only_full_viewer_bundles_while_the_bundle_is_built_again", { timeout: 120_000 }, assertReadersGetOnlyFullViewerBundlesWhileBuilding);
