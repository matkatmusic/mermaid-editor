import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerLastOpenedPath, getBaseUrl, findPartialReplies } from "./server-save-helpers.ts";

async function assertReaderGetsOnlyFullTextsWhileNamedDiagramIsSaved(): Promise<void> {
    const url = `${getBaseUrl()}/api/diagrams/save-readers-named.mmd`;
    const wrongReplies = await findPartialReplies(url, url);
    // Step: later test files see no diagram and no last-opened file from this test.
    rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, "save-readers-named.mmd"));
    rmSync(join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json"));
    assert.equal(wrongReplies.length, 0);
}

test("test_a_reader_gets_only_full_texts_while_a_named_diagram_is_saved", { timeout: 60_000 }, assertReaderGetsOnlyFullTextsWhileNamedDiagramIsSaved);

async function assertReaderGetsOnlyFullTextsWhileOpenedFileIsSaved(): Promise<void> {
    const path = join(mkdtempSync(join(tmpdir(), "save-readers-opened-")), "opened.mmd");
    writeFileSync(path, "flowchart TD\n");
    await registerLastOpenedPath(path);
    const query = `path=${encodeURIComponent(path)}`;
    const wrongReplies = await findPartialReplies(`${getBaseUrl()}/api/open-file?${query}`, `${getBaseUrl()}/api/opened-file?${query}`);
    assert.equal(wrongReplies.length, 0);
}

test("test_a_reader_gets_only_full_texts_while_an_opened_file_is_saved", { timeout: 60_000 }, assertReaderGetsOnlyFullTextsWhileOpenedFileIsSaved);
