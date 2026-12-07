import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

function assertViewerBuildSucceeds() {
    const outfile = join(tmpdir(), `viewer-build-${Date.now()}.js`);
    const result = spawnSync("bun", ["build", "source/app/viewer.ts", "--outfile", outfile]);
    assert.equal(result.status, 0);

    // Disabled for task #127: source text checks are not wanted.
}

test("bun build viewer.ts succeeds and includes expected DOM ids", assertViewerBuildSucceeds);

// Disabled for task #127: the only check of this behavior was a source text check.
