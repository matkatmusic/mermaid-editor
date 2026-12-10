import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { waitMilliseconds } from "../cdp.ts";

// The route tests use the one server of the test run, which only the global setup starts.
function getSharedServer() {
    const diagramsDir = process.env.SHARED_DIAGRAMS_DIR;
    if (!diagramsDir) {
        throw new Error("serverRoutesWatch.test.ts needs the shared server. Run it with: bun test <file>, from the mermaid-editor folder (bunfig.toml starts it).");
    }
    const baseUrl = `http://localhost:${process.env.SHARED_SERVER_PORT}`;
    const lastOpenedFile = join(diagramsDir, ".last-opened.json");
    return { baseUrl, diagramsDir, lastOpenedFile };
}

function getTimeoutMarker() {
    return "timeout" as const;
}

async function assertNextMessageIsChange(reader: ReadableStreamDefaultReader<Uint8Array>) {
    const message = await Promise.race([reader.read(), waitMilliseconds(2000).then(getTimeoutMarker)]);
    assert.notEqual(message, "timeout");
    assert.ok(new TextDecoder().decode((message as Exclude<typeof message, string>).value).includes("data: changed"));
}

async function assertRenameReplacementIsReported(reader: ReadableStreamDefaultReader<Uint8Array>, path: string, text: string) {
    writeFileSync(`${path}.tmp`, text);
    renameSync(`${path}.tmp`, path);
    await assertNextMessageIsChange(reader);
}

async function setOpenedPath(baseUrl: string, lastOpenedFile: string, path: string) {
    writeFileSync(lastOpenedFile, JSON.stringify({ path }));
    await fetch(`${baseUrl}/api/last-opened`);
}

function createNamedSaveFiles() {
    const tempDir = mkdtempSync(join(tmpdir(), "named-save-"));
    const firstPath = join(tempDir, "first.mmd");
    const secondPath = join(tempDir, "second.mmd");
    const unknownPath = join(tempDir, "unknown.mmd");
    writeFileSync(firstPath, "first");
    writeFileSync(secondPath, "second");
    writeFileSync(unknownPath, "unknown");
    return { firstPath, secondPath, unknownPath };
}

async function getSaveStatus(baseUrl: string, query: string, body: string) {
    return (await fetch(`${baseUrl}/api/open-file${query}`, { method: "PUT", body })).status;
}

async function assertWatchRouteFiresAfterRenameTwice(t: TestContext) {
    // Scenario: vim saves by writing a temp file then renaming it over the target.
    const { baseUrl, diagramsDir } = getSharedServer();
    const name = "route-watch-rename.mmd";
    const path = join(diagramsDir, name);
    writeFileSync(path, "one");
    const watchResponse = await fetch(`${baseUrl}/api/watch/${name}`);
    const reader = watchResponse.body!.getReader();
    t.after(reader.cancel.bind(reader));
    await reader.read();
    for (const text of ["two", "three"]) {
        await assertRenameReplacementIsReported(reader, path, text);
    }
}

async function assertOpenedFileRoutesServeTextAndFireChange(t: TestContext) {
    const { baseUrl, lastOpenedFile } = getSharedServer();
    const tempDir = mkdtempSync(join(tmpdir(), "watch-opened-"));
    const openedPath = join(tempDir, "elsewhere.mmd");
    writeFileSync(openedPath, "one");
    await setOpenedPath(baseUrl, lastOpenedFile, openedPath);
    assert.equal(await (await fetch(`${baseUrl}/api/opened-file?path=${encodeURIComponent(openedPath)}`)).text(), "one");
    const watchResponse = await fetch(`${baseUrl}/api/watch-opened?path=${encodeURIComponent(openedPath)}`);
    const reader = watchResponse.body!.getReader();
    t.after(reader.cancel.bind(reader));
    await reader.read();
    writeFileSync(openedPath, "two");
    await assertNextMessageIsChange(reader);
}

async function assertSaveNamesItsOwnFileAndRefusesUnknownPath() {
    const { baseUrl, lastOpenedFile } = getSharedServer();
    const { firstPath, secondPath, unknownPath } = createNamedSaveFiles();
    // The server learns two paths, one after the other, like two tabs that each used Open File.
    await setOpenedPath(baseUrl, lastOpenedFile, firstPath);
    await setOpenedPath(baseUrl, lastOpenedFile, secondPath);
    // Each save lands only in the file it names, even though the second path was learned last.
    assert.equal(await getSaveStatus(baseUrl, `?path=${encodeURIComponent(firstPath)}`, "first saved"), 200);
    assert.equal(readFileSync(firstPath, "utf8"), "first saved");
    assert.equal(readFileSync(secondPath, "utf8"), "second");
    // A save with no path, or with a path the server never learned, fails and writes nothing.
    assert.equal(await getSaveStatus(baseUrl, "", "no path"), 400);
    assert.equal(await getSaveStatus(baseUrl, `?path=${encodeURIComponent(unknownPath)}`, "not allowed"), 400);
    assert.equal(readFileSync(unknownPath, "utf8"), "unknown");
    assert.equal(readFileSync(secondPath, "utf8"), "second");
}

test("watch route still fires after the file is replaced by rename, twice in a row", assertWatchRouteFiresAfterRenameTwice);

test("opened-file routes serve the text and fire a change event for the opened path", assertOpenedFileRoutesServeTextAndFireChange);

test("a save names its own file, and the server refuses a path it did not learn", assertSaveNamesItsOwnFileAndRefusesUnknownPath);
