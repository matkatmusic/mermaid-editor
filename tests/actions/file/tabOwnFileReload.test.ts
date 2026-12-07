import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { closeOpenedSecondPages, openSecondPage, refreshFirstPage } from "./tabOwnFileHelpers.ts";

async function assertReloadedTabKeepsItsOwnNamedDiagram() {
    // Step: tab A opens one diagram of the diagrams folder; tab B opens another.
    const tabB = await openSecondPage();
    await executeExpression("loadDiagram('accountability.mmd')");
    await tabB.evaluate(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    // await waitMilliseconds(1000);
    // Step: reloading tab A shows accountability.mmd again, not the file tab B opened last.
    await refreshFirstPage();
    assert.match(await executeExpression("codeBox.value"), /RAISE_ISSUE/);
}

async function assertNewTabWithNoHistoryOpensWhatAFreshPageOpens() {
    // Step: the last diagram opened by any tab is accountability.mmd.
    await executeExpression("loadDiagram('accountability.mmd')");
    // await waitMilliseconds(500);
    // Step: a new tab has no session history, so it opens that diagram.
    const tabB = await openSecondPage();
    assert.match(await tabB.evaluate("codeBox.value"), /RAISE_ISSUE/);
}

function registerTabOwnFileReloadTests() {
    registerBrowserHooks(import.meta.url);
    afterEach(closeOpenedSecondPages);
    test("test_a_reloaded_tab_keeps_its_own_named_diagram", assertReloadedTabKeepsItsOwnNamedDiagram);
    test("test_a_new_tab_with_no_history_opens_what_a_fresh_page_opens", assertNewTabWithNoHistoryOpensWhatAFreshPageOpens);
}

describe("tab own file reload", registerTabOwnFileReloadTests);
