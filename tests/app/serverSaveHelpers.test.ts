import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerLastOpenedPath, getBaseUrl, findPartialReplies, saveOpenedFile } from "./serverSaveHelpers.ts";

function launchEchoServer(cutLength: number) {
    let storedText = "";
    return Bun.serve({
        port: 0,
        async fetch(request) {
            if (request.method === "PUT") {
                storedText = await request.text();
                return new Response("OK");
            }
            return new Response(storedText.slice(0, cutLength));
        },
    });
}

function assertBaseUrlNamesTheSharedServerPort() {
    // Step: the url holds the port of the shared server.
    assert.equal(getBaseUrl(), `http://localhost:${process.env.SHARED_SERVER_PORT}`);
}
test("test_baseUrl_names_the_shared_server_port", assertBaseUrlNamesTheSharedServerPort);

async function assertFindPartialRepliesReturnsNothingWhenEveryReadIsAFullText() {
    // Step: a server returns exactly the text that was saved last.
    const server = launchEchoServer(Infinity);
    const url = `http://localhost:${server.port}/`;
    const wrongReplies = await findPartialReplies(url, url);
    await server.stop(true);
    // Step: no reply is wrong.
    assert.equal(wrongReplies.length, 0);
}
test("test_findPartialReplies_returns_nothing_when_every_read_is_a_full_text", { timeout: 60_000 }, assertFindPartialRepliesReturnsNothingWhenEveryReadIsAFullText);

async function assertFindPartialRepliesReportsReadsThatAreCutShort() {
    // Step: a server returns only the first 5 characters of the saved text.
    const server = launchEchoServer(5);
    const url = `http://localhost:${server.port}/`;
    const wrongReplies = await findPartialReplies(url, url);
    await server.stop(true);
    // Step: the cut reads are reported.
    assert.ok(wrongReplies.length > 0);
}
test("test_findPartialReplies_reports_reads_that_are_cut_short", { timeout: 60_000 }, assertFindPartialRepliesReportsReadsThatAreCutShort);

async function assertSaveOpenedFileWritesTheTextAfterRegisterLastOpenedPath() {
    // Step: an opened file holds the text "one".
    const path = join(mkdtempSync(join(tmpdir(), "save-helpers-")), "opened.mmd");
    writeFileSync(path, "one");
    // Step: the server may use the path, then the helper saves "two".
    await registerLastOpenedPath(path);
    const response = await saveOpenedFile(path, "two");
    // Step: the save works and the file holds "two".
    assert.equal(response.status, 200);
    assert.equal(readFileSync(path, "utf8"), "two");
}
test("test_saveOpenedFile_writes_the_text_after_registerLastOpenedPath", { timeout: 60_000 }, assertSaveOpenedFileWritesTheTextAfterRegisterLastOpenedPath);
