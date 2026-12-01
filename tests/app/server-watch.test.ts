import { test } from "node:test";
import assert from "node:assert/strict";
// import { mkdtempSync, writeFileSync } from "node:fs";
import { mkdtempSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { waitMilliseconds } from "../cdp.ts";

const baseUrl = () => `http://localhost:${process.env.SHARED_SERVER_PORT}`;
const TRY_COUNT = 40;

interface Watch {
    path: string;
    reader: ReadableStreamDefaultReader<Uint8Array>;
}

// A new watch stream of a named diagram; it returns after the first line of the stream.
async function openNamedWatch(fileName: string): Promise<Watch> {
    const path = join(process.env.SHARED_DIAGRAMS_DIR!, fileName);
    writeFileSync(path, "one");
    const response = await fetch(`${baseUrl()}/api/watch/${fileName}`);
    const reader = response.body!.getReader();
    await reader.read();
    return { path, reader };
}

// A new watch stream of an opened file; it returns after the first line of the stream.
async function openOpenedFileWatch(fileName: string): Promise<Watch> {
    const path = join(mkdtempSync(join(tmpdir(), "watch-race-")), fileName);
    writeFileSync(path, "one");
    writeFileSync(join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json"), JSON.stringify({ path }));
    await fetch(`${baseUrl()}/api/last-opened`);
    const response = await fetch(`${baseUrl()}/api/watch-opened?path=${encodeURIComponent(path)}`);
    const reader = response.body!.getReader();
    await reader.read();
    return { path, reader };
}

// Writes a watched file, starts a second watch at once, and counts the writes that bring no change event.
async function countLostChanges(openWatch: (fileName: string) => Promise<Watch>) {
    let lostCount = 0;
    for (let i = 0; i < TRY_COUNT; i++) {
        const watched = await openWatch(`watch-race-${i}.mmd`);
        writeFileSync(watched.path, "two");
        const other = await openWatch(`watch-race-other-${i}.mmd`);
        const isReported = await Promise.race([watched.reader.read().then(() => true), waitMilliseconds(2000).then(() => false)]);
        if (!isReported)
            lostCount++;
        await watched.reader.cancel();
        await other.reader.cancel();
    }
    return lostCount;
}

// Deletes a watched file, waits for one change event and no second one, then makes the file again.
async function assertDeletionAndReturnAreReported(watched: Watch) {
    const decoder = new TextDecoder();
    // Step: the file disappears; the watch reports it.
    unlinkSync(watched.path);
    let nextRead = watched.reader.read();
    const readNextEvent = (milliseconds: number) => Promise.race([nextRead.then((chunk) => decoder.decode(chunk.value)), waitMilliseconds(milliseconds).then(() => "no event")]);
    assert.equal(await readNextEvent(2000), "data: changed\n\n");
    // Step: the file stays away; the watch reports nothing more.
    nextRead = watched.reader.read();
    assert.equal(await readNextEvent(500), "no event");
    // Step: the file comes back; the watch reports it.
    writeFileSync(watched.path, "one");
    assert.equal(await readNextEvent(2000), "data: changed\n\n");
    await watched.reader.cancel();
}

test("test_a_named_diagram_watch_reports_a_deleted_file_once_and_its_return", async () => {
    await assertDeletionAndReturnAreReported(await openNamedWatch("watch-deleted.mmd"));
});

test("test_an_opened_file_watch_reports_a_deleted_file_once_and_its_return", async () => {
    await assertDeletionAndReturnAreReported(await openOpenedFileWatch("watch-deleted-opened.mmd"));
});

// The server saves by rename; the watch must report one save one time.
async function assertOneEventForOneSave(watched: Watch, saveUrl: string) {
    const decoder = new TextDecoder();
    assert.equal((await fetch(saveUrl, { method: "PUT", body: "saved" })).status, 200);
    let nextRead = watched.reader.read();
    const readNextEvent = (milliseconds: number) => Promise.race([nextRead.then((chunk) => decoder.decode(chunk.value)), waitMilliseconds(milliseconds).then(() => "no event")]);
    assert.equal(await readNextEvent(2000), "data: changed\n\n");
    nextRead = watched.reader.read();
    assert.equal(await readNextEvent(500), "no event");
    await watched.reader.cancel();
}

test("test_a_named_diagram_watch_reports_one_save_one_time", async () => {
    const watched = await openNamedWatch("watch-saved.mmd");
    await assertOneEventForOneSave(watched, `${baseUrl()}/api/diagrams/watch-saved.mmd`);
});

test("test_an_opened_file_watch_reports_one_save_one_time", async () => {
    const watched = await openOpenedFileWatch("watch-saved-opened.mmd");
    await assertOneEventForOneSave(watched, `${baseUrl()}/api/open-file?path=${encodeURIComponent(watched.path)}`);
});

test("test_a_named_diagram_watch_reports_each_change_while_another_watch_starts", { timeout: 120_000 }, async () => {
    assert.equal(await countLostChanges(openNamedWatch), 0);
});

test("test_an_opened_file_watch_reports_each_change_while_another_watch_starts", { timeout: 120_000 }, async () => {
    assert.equal(await countLostChanges(openOpenedFileWatch), 0);
});
