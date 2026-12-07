import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { closeOpenedSecondPages, createDiagramFile, openSecondPage, refreshFirstPage } from "./tabOwnFileHelpers.ts";

function assertDiagramFileHasNodeId() {
    const directory = mkdtempSync(join(tmpdir(), "own-file-helpers-"));
    const path = createDiagramFile(directory, "made.mmd", "B_MADE");
    assert.equal(path, join(directory, "made.mmd"));
    assert.equal(readFileSync(path, "utf8"), 'flowchart TD\n  B_MADE["B_MADE"]\n');
}

async function assertSecondPageEvaluatesExpression() {
    const secondPage = await openSecondPage();
    const value = await secondPage.evaluate("'a' + 'b'");
    assert.equal(value, "ab");
}

async function assertClosedPageRejectsEvaluate() {
    const secondPage = await openSecondPage();
    await closeOpenedSecondPages();
    await assert.rejects(secondPage.evaluate("1 + 1"));
}

async function assertReloadDropsOldPageState() {
    await executeExpression("window.markBeforeTestReload = true");
    await refreshFirstPage();
    const mark = await executeExpression("typeof window.markBeforeTestReload");
    assert.equal(mark, "undefined");
}

function main() {
    registerBrowserHooks(import.meta.url);
    afterEach(closeOpenedSecondPages);
    test("test_createDiagramFile_writes_a_flowchart_with_the_node_id", assertDiagramFileHasNodeId);
    test("test_second_page_evaluate_returns_the_value_of_the_expression", assertSecondPageEvaluatesExpression);
    test("test_closeOpenedSecondPages_closes_the_connection_of_an_opened_page", assertClosedPageRejectsEvaluate);
    test("test_reloadFirstPage_drops_the_state_of_the_old_page", assertReloadDropsOldPageState);
}

if (import.meta.main) {
    main();
}
