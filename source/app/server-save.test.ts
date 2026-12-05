import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileByRename } from "./server-save.ts";

async function assertSaveReplacesTextOfFile() {
    const path = join(mkdtempSync(join(tmpdir(), "server-save-")), "plain.mmd");
    writeFileSync(path, "old\n");
    await writeFileByRename(path, "new\n");
    assert.equal(readFileSync(path, "utf8"), "new\n");
}

async function assertSaveThroughLinkWritesTargetAndKeepsLink() {
    const folder = mkdtempSync(join(tmpdir(), "server-save-link-"));
    const targetPath = join(folder, "target.mmd");
    const linkPath = join(folder, "link.mmd");
    writeFileSync(targetPath, "old\n");
    symlinkSync(targetPath, linkPath);
    await writeFileByRename(linkPath, "new\n");
    assert.equal(readFileSync(targetPath, "utf8"), "new\n");
    assert.equal(readFileSync(linkPath, "utf8"), "new\n");
}

test("test_a_save_replaces_the_text_of_a_file", assertSaveReplacesTextOfFile);
test("test_a_save_through_a_link_writes_the_target_and_keeps_the_link", assertSaveThroughLinkWritesTargetAndKeepsLink);
