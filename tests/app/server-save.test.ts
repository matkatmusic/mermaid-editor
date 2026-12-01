import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, lstatSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SAVE_MILLISECONDS = 10_000;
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
