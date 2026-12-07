/* eslint-disable check-file/filename-naming-convention -- the filename matches the server routes it tests, and a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isValidName } from "../../source/app/serverDiagramRoutes.ts";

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

test("accepts a plain .mmd name", assertAcceptsPlainMmdName);

test("rejects a name without .mmd", assertRejectsNameWithoutMmd);

test("rejects a name with a path in it", assertRejectsNameWithPath);

test("test_server_sends_the_page_shell", assertServerSendsPageShell);

test("last-opened returns the name of the diagram fetched last", assertLastOpenedReturnsLastFetchedName);

// test("test_last_opened_answers_that_nothing_is_opened_when_the_opened_file_is_deleted",
test("test_last_opened_answers_not_found_when_the_opened_file_is_deleted", assertLastOpenedAnswersNotFoundForDeletedFile);
