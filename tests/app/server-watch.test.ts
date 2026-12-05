import { test } from "node:test";
import assert from "node:assert/strict";
// import { mkdtempSync, writeFileSync } from "node:fs";
import { mkdtempSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { waitMilliseconds } from "../cdp.ts";

function getBaseUrl() {
    return `http://localhost:${process.env.SHARED_SERVER_PORT}`;
}

interface Watch {
    path: string;
    reader: ReadableStreamDefaultReader<Uint8Array>;
}

function getTrue() {
    return true;
}

function getFalse() {
    return false;
}

function getNoEvent() {
    return "no event";
}

type StreamChunk = Awaited<ReturnType<ReadableStreamDefaultReader<Uint8Array>["read"]>>;

function decodeChunk(chunk: StreamChunk) {
    return new TextDecoder().decode(chunk.value);
}

// The next stream chunk as text, or "no event" when none comes in time.
function readNextEvent(nextRead: Promise<StreamChunk>, milliseconds: number) {
    return Promise.race([nextRead.then(decodeChunk), waitMilliseconds(milliseconds).then(getNoEvent)]);
}

// A new watch stream of a named diagram; it returns after the first line of the stream.
async function openNamedWatch(fileName: string): Promise<Watch> {
    const path = join(process.env.SHARED_DIAGRAMS_DIR!, fileName);
    writeFileSync(path, "one");
    const response = await fetch(`${getBaseUrl()}/api/watch/${fileName}`);
    const reader = response.body!.getReader();
    await reader.read();
    return { path, reader };
}

// A new watch stream of an opened file; it returns after the first line of the stream.
async function openOpenedFileWatch(fileName: string): Promise<Watch> {
    const path = join(mkdtempSync(join(tmpdir(), "watch-race-")), fileName);
    writeFileSync(path, "one");
    writeFileSync(join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json"), JSON.stringify({ path }));
    await fetch(`${getBaseUrl()}/api/last-opened`);
    const response = await fetch(`${getBaseUrl()}/api/watch-opened?path=${encodeURIComponent(path)}`);
    const reader = response.body!.getReader();
    await reader.read();
    return { path, reader };
}

// Writes a watched file, starts a second watch at once, and counts the writes that bring no change event.
async function countLostChanges(openWatch: (fileName: string) => Promise<Watch>) {
    const tryCount = 40;
    let lostCount = 0;
    for (let i = 0; i < tryCount; i++) {
        const watched = await openWatch(`watch-race-${i}.mmd`);
        writeFileSync(watched.path, "two");
        const other = await openWatch(`watch-race-other-${i}.mmd`);
        const isReported = await Promise.race([watched.reader.read().then(getTrue), waitMilliseconds(2000).then(getFalse)]);
        if (!isReported)
            lostCount++;
        await watched.reader.cancel();
        await other.reader.cancel();
    }
    return lostCount;
}

// Deletes a watched file, waits for one change event and no second one, then makes the file again.
async function assertDeletionAndReturnAreReported(watched: Watch) {
    // Step: the file disappears; the watch reports it.
    unlinkSync(watched.path);
    assert.equal(await readNextEvent(watched.reader.read(), 2000), "data: changed\n\n");
    // Step: the file stays away; the watch reports nothing more.  This read stays open, and the next step takes its event: a second read would wait behind it.
    const pendingRead = watched.reader.read();
    assert.equal(await readNextEvent(pendingRead, 500), "no event");
    // Step: the file comes back; the watch reports it.
    writeFileSync(watched.path, "one");
    assert.equal(await readNextEvent(pendingRead, 2000), "data: changed\n\n");
    await watched.reader.cancel();
}

async function assertNamedDiagramWatchReportsDeletion() {
    await assertDeletionAndReturnAreReported(await openNamedWatch("watch-deleted.mmd"));
}

async function assertOpenedFileWatchReportsDeletion() {
    await assertDeletionAndReturnAreReported(await openOpenedFileWatch("watch-deleted-opened.mmd"));
}

test("test_a_named_diagram_watch_reports_a_deleted_file_once_and_its_return", assertNamedDiagramWatchReportsDeletion);

test("test_an_opened_file_watch_reports_a_deleted_file_once_and_its_return", assertOpenedFileWatchReportsDeletion);

// The server saves by rename; the watch must report one save one time.
async function assertOneEventForOneSave(watched: Watch, saveUrl: string) {
    assert.equal((await fetch(saveUrl, { method: "PUT", body: "saved" })).status, 200);
    assert.equal(await readNextEvent(watched.reader.read(), 2000), "data: changed\n\n");
    assert.equal(await readNextEvent(watched.reader.read(), 500), "no event");
    await watched.reader.cancel();
}

async function assertNamedDiagramWatchReportsOneSave() {
    const watched = await openNamedWatch("watch-saved.mmd");
    await assertOneEventForOneSave(watched, `${getBaseUrl()}/api/diagrams/watch-saved.mmd`);
}

async function assertOpenedFileWatchReportsOneSave() {
    const watched = await openOpenedFileWatch("watch-saved-opened.mmd");
    await assertOneEventForOneSave(watched, `${getBaseUrl()}/api/open-file?path=${encodeURIComponent(watched.path)}`);
}

async function assertNamedDiagramWatchLosesNoChange() {
    assert.equal(await countLostChanges(openNamedWatch), 0);
}

async function assertOpenedFileWatchLosesNoChange() {
    assert.equal(await countLostChanges(openOpenedFileWatch), 0);
}

test("test_a_named_diagram_watch_reports_one_save_one_time", assertNamedDiagramWatchReportsOneSave);

test("test_an_opened_file_watch_reports_one_save_one_time", assertOpenedFileWatchReportsOneSave);

test("test_a_named_diagram_watch_reports_each_change_while_another_watch_starts", { timeout: 120_000 }, assertNamedDiagramWatchLosesNoChange);

test("test_an_opened_file_watch_reports_each_change_while_another_watch_starts", { timeout: 120_000 }, assertOpenedFileWatchLosesNoChange);
