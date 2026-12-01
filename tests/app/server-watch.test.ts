import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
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

test("test_a_named_diagram_watch_reports_each_change_while_another_watch_starts", { timeout: 120_000 }, async () => {
    assert.equal(await countLostChanges(openNamedWatch), 0);
});

test("test_an_opened_file_watch_reports_each_change_while_another_watch_starts", { timeout: 120_000 }, async () => {
    assert.equal(await countLostChanges(openOpenedFileWatch), 0);
});
