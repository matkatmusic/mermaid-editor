import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatchRequest } from "./server.ts";

async function assertRootPathReturnsViewerPage() {
    const response = await dispatchRequest(new Request("http://localhost/"), "script");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Content-Type"), "text/html; charset=utf-8");
    assert.match(await response.text(), /<script src="viewer\.js"><\/script>/);
}

async function assertMermaidPathReturnsGivenScript() {
    const response = await dispatchRequest(new Request("http://localhost/mermaid.min.js"), "patched-script-text");
    assert.equal(response.headers.get("Content-Type"), "text/javascript");
    assert.equal(await response.text(), "patched-script-text");
}

async function assertUnknownPathReturnsNotFound() {
    const response = await dispatchRequest(new Request("http://localhost/no-such-route-here"), "script");
    assert.equal(response.status, 404);
}

test("test_root_path_returns_html_page_that_loads_viewer_script", assertRootPathReturnsViewerPage);
test("test_mermaid_path_returns_the_script_text_it_was_given", assertMermaidPathReturnsGivenScript);
test("test_unknown_path_returns_not_found", assertUnknownPathReturnsNotFound);
