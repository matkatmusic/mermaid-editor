import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const tempDir = mkdtempSync(join(tmpdir(), "opened-file-routes-"));
const lastOpenedFile = join(tempDir, ".last-opened.json");
process.env.LAST_OPENED_FILE = lastOpenedFile;
const { LAST_OPENED_FILE } = await import("./server-paths.ts");
const { dispatchOpenedFileRoutes } = await import("./server-opened-file-routes.ts");

function sendRequest(method: string, pathname: string, body?: string) {
    const url = new URL(`http://localhost${pathname}`);
    return dispatchOpenedFileRoutes(new Request(url, { method, body }), url);
}

test("test_the_last_opened_file_of_the_test_is_the_temporary_file", () => {
    assert.equal(LAST_OPENED_FILE, lastOpenedFile);
});

test("test_an_unknown_route_gives_no_response", async () => {
    const response = await sendRequest("GET", "/api/unknown");
    assert.equal(response, undefined);
});

test("test_a_known_path_with_the_wrong_method_gives_no_response", async () => {
    const response = await sendRequest("POST", "/api/opened-file");
    assert.equal(response, undefined);
});

test("test_reading_an_opened_file_without_a_path_gives_400", async () => {
    const response = await sendRequest("GET", "/api/opened-file");
    assert.equal(response!.status, 400);
});

test("test_reading_a_path_the_server_never_opened_gives_400", async () => {
    const neverOpenedPath = join(tempDir, "never-opened.mmd");
    writeFileSync(neverOpenedPath, "graph TD");
    const response = await sendRequest("GET", `/api/opened-file?path=${encodeURIComponent(neverOpenedPath)}`);
    assert.equal(response!.status, 400);
});

test("test_the_last_opened_route_gives_204_when_no_file_was_opened_before", async () => {
    const response = await sendRequest("GET", "/api/last-opened");
    assert.equal(response!.status, 204);
});

test("test_the_last_opened_route_gives_404_when_the_saved_file_is_gone", async () => {
    writeFileSync(lastOpenedFile, JSON.stringify({ path: join(tempDir, "gone.mmd") }));
    const response = await sendRequest("GET", "/api/last-opened");
    assert.equal(response!.status, 404);
});

test("test_the_last_opened_route_gives_the_path_and_text_of_the_saved_file", async () => {
    const diagramPath = join(tempDir, "last.mmd");
    writeFileSync(diagramPath, "graph TD; A-->B");
    writeFileSync(lastOpenedFile, JSON.stringify({ path: diagramPath }));
    const response = await sendRequest("GET", "/api/last-opened");
    assert.deepEqual(await response!.json(), { path: diagramPath, text: "graph TD; A-->B" });
});

test("test_a_path_from_the_last_opened_route_can_be_read_and_saved", async () => {
    const diagramPath = join(tempDir, "readable.mmd");
    writeFileSync(diagramPath, "before");
    writeFileSync(lastOpenedFile, JSON.stringify({ path: diagramPath }));
    await sendRequest("GET", "/api/last-opened");
    const pathQuery = `?path=${encodeURIComponent(diagramPath)}`;
    const readResponse = await sendRequest("GET", `/api/opened-file${pathQuery}`);
    assert.equal(await readResponse!.text(), "before");
    const saveResponse = await sendRequest("PUT", `/api/open-file${pathQuery}`, "after");
    assert.equal(saveResponse!.status, 200);
    assert.equal(readFileSync(diagramPath, "utf8"), "after");
});

test("test_watching_an_opened_path_gives_an_event_stream", async () => {
    const diagramPath = join(tempDir, "watched.mmd");
    writeFileSync(diagramPath, "watched");
    writeFileSync(lastOpenedFile, JSON.stringify({ path: diagramPath }));
    await sendRequest("GET", "/api/last-opened");
    const response = await sendRequest("GET", `/api/watch-opened?path=${encodeURIComponent(diagramPath)}`);
    assert.equal(response!.headers.get("Content-Type"), "text/event-stream");
    await response!.body!.cancel();
});

test("test_watching_a_path_the_server_never_opened_gives_400", async () => {
    const response = await sendRequest("GET", `/api/watch-opened?path=${encodeURIComponent(join(tempDir, "other.mmd"))}`);
    assert.equal(response!.status, 400);
});
