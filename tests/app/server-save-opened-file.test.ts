import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, lstatSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerLastOpenedPath, saveOpenedFile } from "./server-save-helpers.ts";

async function assertSaveKeepsThePermissionsOfTheFile() {
    const path = join(mkdtempSync(join(tmpdir(), "save-permissions-")), "private.mmd");
    writeFileSync(path, "one");
    chmodSync(path, 0o660);
    await registerLastOpenedPath(path);
    assert.equal((await saveOpenedFile(path, "two")).status, 200);
    assert.equal(readFileSync(path, "utf8"), "two");
    assert.equal(statSync(path).mode & 0o7777, 0o660);
}
test("test_a_save_keeps_the_permissions_of_the_file", assertSaveKeepsThePermissionsOfTheFile);

async function assertSaveDoesNotReplaceAReadOnlyFile() {
    const path = join(mkdtempSync(join(tmpdir(), "save-read-only-")), "locked.mmd");
    writeFileSync(path, "one");
    chmodSync(path, 0o444);
    await registerLastOpenedPath(path);
    assert.equal((await saveOpenedFile(path, "two")).status, 500);
    assert.equal(readFileSync(path, "utf8"), "one");
}
test("test_a_save_does_not_replace_a_read_only_file", assertSaveDoesNotReplaceAReadOnlyFile);

async function assertSaveThroughALinkWritesTheTargetAndKeepsTheLink() {
    // Step: the link is in one folder and its target is in a different folder.
    const target = join(mkdtempSync(join(tmpdir(), "save-target-")), "target.mmd");
    writeFileSync(target, "one");
    const link = join(mkdtempSync(join(tmpdir(), "save-link-")), "link.mmd");
    symlinkSync(target, link);
    await registerLastOpenedPath(link);
    // Step: the save goes to the target, and the link stays a link.
    assert.equal((await saveOpenedFile(link, "two")).status, 200);
    assert.equal(readFileSync(target, "utf8"), "two");
    assert.ok(lstatSync(link).isSymbolicLink());
}
test("test_a_save_through_a_link_writes_the_target_and_keeps_the_link", assertSaveThroughALinkWritesTheTargetAndKeepsTheLink);

async function assertSaveThroughALinkWithAMissingTargetMakesTheTarget() {
    const target = join(mkdtempSync(join(tmpdir(), "save-gone-target-")), "target.mmd");
    writeFileSync(target, "one");
    const link = join(mkdtempSync(join(tmpdir(), "save-gone-link-")), "link.mmd");
    symlinkSync(target, link);
    await registerLastOpenedPath(link);
    rmSync(target);
    assert.equal((await saveOpenedFile(link, "two")).status, 200);
    assert.equal(readFileSync(target, "utf8"), "two");
    assert.ok(lstatSync(link).isSymbolicLink());
}
test("test_a_save_through_a_link_with_a_missing_target_makes_the_target", assertSaveThroughALinkWithAMissingTargetMakesTheTarget);

async function assertSaveOfAnEmptyTextMakesTheFileEmpty() {
    const path = join(mkdtempSync(join(tmpdir(), "save-empty-")), "empty.mmd");
    writeFileSync(path, "one");
    await registerLastOpenedPath(path);
    assert.equal((await saveOpenedFile(path, "")).status, 200);
    assert.equal(readFileSync(path, "utf8"), "");
}
test("test_a_save_of_an_empty_text_makes_the_file_empty", assertSaveOfAnEmptyTextMakesTheFileEmpty);
