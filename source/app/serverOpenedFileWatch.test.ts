import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createOpenedFileChangeStream } from "./serverOpenedFileWatch.ts";

async function readNextText(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<string> {
    const chunk = await reader.read();
    return new TextDecoder().decode(chunk.value);
}

async function assertStreamSendsOkAndThenEachChange(): Promise<void> {
    const folder = mkdtempSync(join(tmpdir(), "opened-file-watch-"));
    const path = join(folder, "watched.mmd");
    writeFileSync(path, "one");
    const reader = createOpenedFileChangeStream(path).getReader();
    // The first message tells the page that the stream is open.
    assert.equal(await readNextText(reader), ":ok\n\n");
    // A write to the file sends one change message.
    writeFileSync(path, "longer content");
    assert.equal(await readNextText(reader), "data: changed\n\n");
    // The cancel stops the watch, so the test can end.
    await reader.cancel();
    rmSync(folder, { recursive: true });
}

test("test_the_opened_file_change_stream_sends_ok_and_then_each_change", assertStreamSendsOkAndThenEachChange);
