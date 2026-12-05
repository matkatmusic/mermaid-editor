import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isValidName } from "../../source/app/server-diagram-routes.ts";
import { waitMilliseconds } from "../cdp.ts";

interface LastOpenedDiagram {
    name: string;
}

// The route tests use the one server of the test run, which only the global setup starts.
function getSharedServer() {
    const diagramsDir = process.env.SHARED_DIAGRAMS_DIR;
    if (!diagramsDir) {
        throw new Error("server-routes.test.ts needs the shared server. Run it with: bun test <file>, from the mermaid-editor folder (bunfig.toml starts it).");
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

function assertAcceptsPlainMmdName() {
    assert.equal(isValidName("my-diagram.mmd"), true);
}

function assertRejectsNameWithoutMmd() {
    assert.equal(isValidName("my-diagram"), false);
}

function assertRejectsNameWithPath() {
    assert.equal(isValidName("../secret.mmd"), false);
}

async function assertServerSendsPageShell() {
    const { baseUrl } = getSharedServer();
    // Step: ask the server for the root page.
    const pageText = await (await fetch(`${baseUrl}/`)).text();
    // Step: the page is the shell, which loads the viewer script.
    assert.ok(pageText.includes(`<script src="viewer.js"></script>`));
    // Step: the page is not index.html, which has its own header.
    assert.ok(!pageText.includes(`id="header"`));
}

async function assertLastOpenedReturnsLastFetchedName() {
    const { baseUrl, diagramsDir, lastOpenedFile } = getSharedServer();
    const name = "route-last-opened.mmd";
    writeFileSync(join(diagramsDir, name), "flowchart TD\n  B_A[\"A\"]\n");
    // Step: nothing is opened yet.
    rmSync(lastOpenedFile, { force: true });
    assert.equal((await fetch(`${baseUrl}/api/last-opened`)).status, 204);
    await fetch(`${baseUrl}/api/diagrams/${name}`);
    const lastOpened = (await (await fetch(`${baseUrl}/api/last-opened`)).json()) as LastOpenedDiagram;
    assert.deepEqual(lastOpened, { name });
}

async function assertLastOpenedAnswersNotFoundForDeletedFile() {
    const { baseUrl, lastOpenedFile } = getSharedServer();
    // Step: the last-opened file names a file that is not there.
    const missingPath = join(mkdtempSync(join(tmpdir(), "last-opened-missing-")), "gone.mmd");
    writeFileSync(lastOpenedFile, JSON.stringify({ path: missingPath }));
    // Step: the server answers as when nothing is opened, so the page loads its start diagram.
    // assert.equal((await fetch(`${baseUrl}/api/last-opened`)).status, 204);
    // Step: the server answers "not found", so the page shows "Open a file".
    assert.equal((await fetch(`${baseUrl}/api/last-opened`)).status, 404);
    // Step: later test files do not see this path.
    rmSync(lastOpenedFile);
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

test("accepts a plain .mmd name", assertAcceptsPlainMmdName);

test("rejects a name without .mmd", assertRejectsNameWithoutMmd);

test("rejects a name with a path in it", assertRejectsNameWithPath);

test("test_server_sends_the_page_shell", assertServerSendsPageShell);

test("last-opened returns the name of the diagram fetched last", assertLastOpenedReturnsLastFetchedName);

// test("test_last_opened_answers_that_nothing_is_opened_when_the_opened_file_is_deleted",
test("test_last_opened_answers_not_found_when_the_opened_file_is_deleted", assertLastOpenedAnswersNotFoundForDeletedFile);

test("watch route still fires after the file is replaced by rename, twice in a row", assertWatchRouteFiresAfterRenameTwice);

test("opened-file routes serve the text and fire a change event for the opened path", assertOpenedFileRoutesServeTextAndFireChange);

test("a save names its own file, and the server refuses a path it did not learn", assertSaveNamesItsOwnFileAndRefusesUnknownPath);
