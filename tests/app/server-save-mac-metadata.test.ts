import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { registerLastOpenedPath, saveOpenedFile } from "./server-save-helpers.ts";

function getMacOnlyOptions() {
    return { skip: process.platform !== "darwin" };
}

function getExtraFileData() {
    // A Finder tag list as a property list: one red tag.
    const finderTagHex = Buffer.from('<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><array><string>Red\n6</string></array></plist>').toString("hex");
    const ownValueHex = Buffer.from("own value").toString("hex");
    return [["com.apple.metadata:_kMDItemUserTags", finderTagHex], ["com.example.own", ownValueHex]];
}

function executeXattr(args: string[]) {
    const result = spawnSync("/usr/bin/xattr", args, { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.replace(/\s/g, "").toLowerCase();
}

async function assertSaveKeepsFinderTagsAndOtherExtraFileData() {
    const extraFileData = getExtraFileData();
    // Step: the file has a Finder tag and one more extra attribute.
    const path = join(mkdtempSync(join(tmpdir(), "save-extra-data-")), "tagged.mmd");
    writeFileSync(path, "a long old text");
    for (const [name, valueHex] of extraFileData)
        executeXattr(["-wx", name, valueHex, path]);
    await registerLastOpenedPath(path);
    // Step: after a save of a shorter text, the file holds only that text and still has both attributes.
    assert.equal((await saveOpenedFile(path, "two")).status, 200);
    assert.equal(readFileSync(path, "utf8"), "two");
    for (const [name, valueHex] of extraFileData)
        assert.equal(executeXattr(["-px", name, path]), valueHex);
}

async function assertSaveKeepsCreationDateOfFile() {
    const path = join(mkdtempSync(join(tmpdir(), "save-creation-date-")), "dated.mmd");
    writeFileSync(path, "one");
    const creationTimeBefore = statSync(path).birthtimeMs;
    await registerLastOpenedPath(path);
    assert.equal((await saveOpenedFile(path, "two")).status, 200);
    assert.equal(statSync(path).birthtimeMs, creationTimeBefore);
}

test("test_a_save_keeps_the_finder_tags_and_the_other_extra_file_data", getMacOnlyOptions(), assertSaveKeepsFinderTagsAndOtherExtraFileData);

test("test_a_save_keeps_the_creation_date_of_the_file", getMacOnlyOptions(), assertSaveKeepsCreationDateOfFile);
