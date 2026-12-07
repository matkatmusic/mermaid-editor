import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { setServerLastOpenedPath, closeOpenedSecondPages, createDiagramFile, openSecondPage } from "./tabOwnFileHelpers.ts";

// A page's watcher can read a named diagram late, and that GET writes the last-opened file again.
async function assertServerMayUseSeededPathAfterLateRead() {
    const directory = mkdtempSync(join(tmpdir(), "seed-race-"));
    const file = createDiagramFile(directory, "raced.mmd", "B_RACED");
    // Step: one GET of a named diagram lands between the seed write and the seed request.
    let requestCount = 0;
    const readNamedDiagramOnce = async () => {
        requestCount++;
        if (requestCount === 1)
            await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`);
    };
    await setServerLastOpenedPath(file, readNamedDiagramOnce);
    // Step: the server accepts the seeded path.
    const reply = await fetch(`http://localhost:${SERVER_PORT}/api/opened-file?path=${encodeURIComponent(file)}`);
    assert.equal(reply.status, 200);
}

// A hidden page gets little processor time, so its steps can take longer than their wait.
async function assertFirstPageStaysVisibleWhileSecondPageIsOpen() {
    await openSecondPage();
    assert.equal(await executeExpression("document.visibilityState"), "visible");
}

async function assertSecondPageEvaluateFailsWhenExpressionThrows() {
    const tabB = await openSecondPage();
    // Step: the page expression throws, so the call fails with the text of the page error.
    await assert.rejects(tabB.evaluate("(() => { throw new Error('second page fault'); })()"), /page expression failed: Error: second page fault/);
}

async function assertSecondPageSendFailsWhenChromeRefusesCommand() {
    const tabB = await openSecondPage();
    // Step: Chrome refuses a symbol by value, so the call fails with the Chrome error text.
    await assert.rejects(tabB.evaluate("Symbol('refused')"), /CDP Runtime\.evaluate failed: Object couldn't be returned by value/);
}

function registerSecondPageTests() {
    registerBrowserHooks(import.meta.url);
    afterEach(closeOpenedSecondPages);
    test("test_the_server_may_use_a_seeded_path_after_a_late_read_of_a_named_diagram", assertServerMayUseSeededPathAfterLateRead);
    test("test_the_first_page_stays_visible_while_a_second_page_is_open", assertFirstPageStaysVisibleWhileSecondPageIsOpen);
    test("test_the_second_page_evaluate_fails_when_the_page_expression_throws", assertSecondPageEvaluateFailsWhenExpressionThrows);
    test("test_the_second_page_send_fails_when_chrome_refuses_the_command", assertSecondPageSendFailsWhenChromeRefusesCommand);
}

describe("tab second page", registerSecondPageTests);
