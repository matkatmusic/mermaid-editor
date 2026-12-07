import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { countFindPanels, getFindPanelSelector, openFindPanelFromSource, resetEditorForFindTest, fillFindField } from "./sourceFindHelpers.ts";

async function assertStartFindTestLoadsTheTwoBlocksAndShowsNoFindPanel() {
    // Step: start a find test.
    await resetEditorForFindTest();
    // Step: the source holds the two blocks, and no find box shows.
    assert.match(await executeExpression<string>("codeBox.value"), /B_A\["Old label"\]/);
    assert.equal(await countFindPanels(), 0);
}

async function assertOpenFindPanelFromSourceShowsOneFindPanel() {
    await resetEditorForFindTest();
    await openFindPanelFromSource();
    assert.equal(await countFindPanels(), 1);
}

async function assertFillFindFieldKeepsTheTypedTextInTheSearchField() {
    await resetEditorForFindTest();
    await openFindPanelFromSource();
    await fillFindField("search", "Old label");
    assert.equal(await executeExpression(`document.querySelector('${getFindPanelSelector()} input[name=search]').value`), "Old label");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_resetEditorForFindTest_loads_the_two_blocks_and_shows_no_find_panel", assertStartFindTestLoadsTheTwoBlocksAndShowsNoFindPanel);
    test("test_openFindPanelFromSource_shows_one_find_panel", assertOpenFindPanelFromSourceShowsOneFindPanel);
    test("test_fillFindField_keeps_the_typed_text_in_the_search_field", assertFillFindFieldKeepsTheTypedTextInTheSearchField);
}

if (import.meta.main) {
    main();
}
