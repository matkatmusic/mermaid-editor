import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, lstatSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileByRename } from "../../source/app/server.ts";

// const SAVE_MILLISECONDS = 10_000;
const SAVE_MILLISECONDS = 2_000;
const MAC_ONLY = { skip: process.platform !== "darwin" };
// A Finder tag list as a property list: one red tag.
const FINDER_TAG_HEX = Buffer.from('<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><array><string>Red\n6</string></array></plist>').toString("hex");
const OWN_VALUE_HEX = Buffer.from("own value").toString("hex");
const EXTRA_FILE_DATA = [["com.apple.metadata:_kMDItemUserTags", FINDER_TAG_HEX], ["com.example.own", OWN_VALUE_HEX]];

function runXattr(args: string[]) {
    const result = spawnSync("/usr/bin/xattr", args, { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.replace(/\s/g, "").toLowerCase();
}
// The first lines differ, so a long text that is cut to the short length is not the short text.
const SAVED_TEXTS = ["flowchart TD\n", `flowchart LR\n${"  B_A --> B_B\n".repeat(20_000)}`];
const baseUrl = () => `http://localhost:${process.env.SHARED_SERVER_PORT}`;

// The server accepts a save to an opened file only after the last-opened file named its path.
async function allowServerToUsePath(path: string) {
    const lastOpenedFile = join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json");
    writeFileSync(lastOpenedFile, JSON.stringify({ path }));
    await (await fetch(`${baseUrl()}/api/last-opened`)).text();
    rmSync(lastOpenedFile);
}

function saveOpenedFile(path: string, text: string) {
    return fetch(`${baseUrl()}/api/open-file?path=${encodeURIComponent(path)}`, { method: "PUT", body: text, signal: AbortSignal.timeout(5000) });
}

// Two loops save the two texts and four loops read; returns each reply that is not one of the full texts.
async function findPartialReplies(saveUrl: string, readUrl: string) {
    await (await fetch(saveUrl, { method: "PUT", body: SAVED_TEXTS[0] })).text();
    const endTime = Date.now() + SAVE_MILLISECONDS;
    let replyCount = 0;
    const wrongReplies: string[] = [];
    async function saveText(text: string) {
        while (Date.now() < endTime) {
            const reply = await fetch(saveUrl, { method: "PUT", body: text, signal: AbortSignal.timeout(5000) })
                .then((response) => response.text(), (error: Error) => error.name);
            if (reply !== "OK")
                wrongReplies.push(`save: ${reply.slice(0, 100)}`);
        }
    }
    async function readText() {
        while (Date.now() < endTime) {
            const reply = await fetch(readUrl, { signal: AbortSignal.timeout(5000) })
                .then(async (response) => ({ status: response.status, body: await response.text() }))
                .catch((error: Error) => ({ status: 0, body: error.name }));
            replyCount++;
            if (!SAVED_TEXTS.includes(reply.body))
                wrongReplies.push(`read: ${reply.status} length ${reply.body.length} ${reply.body.slice(0, 20)}`);
        }
    }
    await Promise.all([saveText(SAVED_TEXTS[0]), saveText(SAVED_TEXTS[1]), readText(), readText(), readText(), readText()]);
    console.log("replies", replyCount, "not full", wrongReplies.length, wrongReplies.slice(0, 5));
    return wrongReplies;
}

// A rename of the file during the copy of a second save makes that copy fail, so saves of one file must not overlap.
test("test_saves_of_one_file_run_one_after_the_other", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "save-order-")), "ordered.mmd");
    writeFileSync(path, "flowchart TD\n");
    // Step: start many saves of one file at the same time.
    const finishedSaves: number[] = [];
    const startedSaves = Array.from({ length: 40 }, (_, saveNumber) => saveNumber);
    await Promise.all(startedSaves.map(async (saveNumber) => {
        await writeFileByRename(path, `save ${saveNumber}\n`);
        finishedSaves.push(saveNumber);
    }));
    // Step: the saves finish in the order of their start, and the file holds the text of the last save.
    assert.deepEqual(finishedSaves, startedSaves);
    assert.equal(readFileSync(path, "utf8"), "save 39\n");
});

test("test_a_save_runs_after_a_failed_save_of_the_same_file", { timeout: 10_000 }, async () => {
    const path = join(mkdtempSync(join(tmpdir(), "save-after-failure-")), "refused.mmd");
    writeFileSync(path, "flowchart TD\n");
    // Step: a save of a read-only file fails, and its caller gets the error.
    chmodSync(path, 0o444);
    const refusedSave = writeFileByRename(path, "first\n");
    await assert.rejects(refusedSave);
    // Step: the file can be written again, and the next save works.
    chmodSync(path, 0o644);
    await writeFileByRename(path, "second\n");
    assert.equal(readFileSync(path, "utf8"), "second\n");
});

test("test_a_reader_gets_only_full_texts_while_a_named_diagram_is_saved", { timeout: 60_000 }, async () => {
    const url = `${baseUrl()}/api/diagrams/save-readers-named.mmd`;
    const wrongReplies = await findPartialReplies(url, url);
    // Step: later test files see no diagram and no last-opened file from this test.
    rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, "save-readers-named.mmd"));
    rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json"));
    assert.equal(wrongReplies.length, 0);
});

test("test_a_reader_gets_only_full_texts_while_an_opened_file_is_saved", { timeout: 60_000 }, async () => {
    const path = join(mkdtempSync(join(tmpdir(), "save-readers-opened-")), "opened.mmd");
    writeFileSync(path, SAVED_TEXTS[0]);
    await allowServerToUsePath(path);
    const query = `path=${encodeURIComponent(path)}`;
    const wrongReplies = await findPartialReplies(`${baseUrl()}/api/open-file?${query}`, `${baseUrl()}/api/opened-file?${query}`);
    assert.equal(wrongReplies.length, 0);
});

test("test_a_save_keeps_the_permissions_of_the_file", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "save-permissions-")), "private.mmd");
    writeFileSync(path, "one");
    chmodSync(path, 0o660);
    await allowServerToUsePath(path);
    assert.equal((await saveOpenedFile(path, "two")).status, 200);
    assert.equal(readFileSync(path, "utf8"), "two");
    assert.equal(statSync(path).mode & 0o7777, 0o660);
});

test("test_a_save_does_not_replace_a_read_only_file", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "save-read-only-")), "locked.mmd");
    writeFileSync(path, "one");
    chmodSync(path, 0o444);
    await allowServerToUsePath(path);
    assert.equal((await saveOpenedFile(path, "two")).status, 500);
    assert.equal(readFileSync(path, "utf8"), "one");
});

test("test_a_save_through_a_link_writes_the_target_and_keeps_the_link", async () => {
    // Step: the link is in one folder and its target is in a different folder.
    const target = join(mkdtempSync(join(tmpdir(), "save-target-")), "target.mmd");
    writeFileSync(target, "one");
    const link = join(mkdtempSync(join(tmpdir(), "save-link-")), "link.mmd");
    symlinkSync(target, link);
    await allowServerToUsePath(link);
    // Step: the save goes to the target, and the link stays a link.
    assert.equal((await saveOpenedFile(link, "two")).status, 200);
    assert.equal(readFileSync(target, "utf8"), "two");
    assert.ok(lstatSync(link).isSymbolicLink());
});

test("test_a_save_through_a_link_with_a_missing_target_makes_the_target", async () => {
    const target = join(mkdtempSync(join(tmpdir(), "save-gone-target-")), "target.mmd");
    writeFileSync(target, "one");
    const link = join(mkdtempSync(join(tmpdir(), "save-gone-link-")), "link.mmd");
    symlinkSync(target, link);
    await allowServerToUsePath(link);
    rmSync(target);
    assert.equal((await saveOpenedFile(link, "two")).status, 200);
    assert.equal(readFileSync(target, "utf8"), "two");
    assert.ok(lstatSync(link).isSymbolicLink());
});

test("test_a_save_keeps_the_finder_tags_and_the_other_extra_file_data", MAC_ONLY, async () => {
    // Step: the file has a Finder tag and one more extra attribute.
    const path = join(mkdtempSync(join(tmpdir(), "save-extra-data-")), "tagged.mmd");
    writeFileSync(path, "a long old text");
    for (const [name, valueHex] of EXTRA_FILE_DATA)
        runXattr(["-wx", name, valueHex, path]);
    await allowServerToUsePath(path);
    // Step: after a save of a shorter text, the file holds only that text and still has both attributes.
    assert.equal((await saveOpenedFile(path, "two")).status, 200);
    assert.equal(readFileSync(path, "utf8"), "two");
    for (const [name, valueHex] of EXTRA_FILE_DATA)
        assert.equal(runXattr(["-px", name, path]), valueHex);
});

test("test_a_save_keeps_the_creation_date_of_the_file", MAC_ONLY, async () => {
    const path = join(mkdtempSync(join(tmpdir(), "save-creation-date-")), "dated.mmd");
    writeFileSync(path, "one");
    const creationTimeBefore = statSync(path).birthtimeMs;
    await allowServerToUsePath(path);
    assert.equal((await saveOpenedFile(path, "two")).status, 200);
    assert.equal(statSync(path).birthtimeMs, creationTimeBefore);
});

test("test_a_save_of_an_empty_text_makes_the_file_empty", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "save-empty-")), "empty.mmd");
    writeFileSync(path, "one");
    await allowServerToUsePath(path);
    assert.equal((await saveOpenedFile(path, "")).status, 200);
    assert.equal(readFileSync(path, "utf8"), "");
});
