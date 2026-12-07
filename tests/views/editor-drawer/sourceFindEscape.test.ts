import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer } from "../../editorHelpers.ts";
import { KeyName, dispatchKeyPress } from "../../realInput.ts";
import { countFindPanels, getFindPanelSelector, openFindPanelFromSource, resetEditorForFindTest, fillFindField } from "./sourceFindHelpers.ts";

async function assertEscapeInTheFindPanelClosesOnlyThePanel() {
    // Scenario: the first Escape closes the find box and keeps the selected block.
    await resetEditorForFindTest();
    await dispatchNodeClick("B_A");
    await openFindPanelFromSource();
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await countFindPanels(), 0);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
}

async function assertSecondEscapeAfterTheFindPanelClosesClearsTheSelectedBlock() {
    // Scenario: with the find box closed, the next Escape clears the selected block.
    await resetEditorForFindTest();
    await dispatchNodeClick("B_A");
    await openFindPanelFromSource();
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await countFindPanels(), 0);
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await executeExpression("selectedEditorNodeId"), null);
}

async function assertSecondEscapeClearsTheSelectedBlockWhenAFoundMatchIsSelected() {
    // Scenario: 2 presses of Escape are enough after a find with a match.
    await resetEditorForFindTest();
    await dispatchNodeClick("B_A");
    await openFindPanelFromSource();
    await fillFindField("search", "Old label");
    await executeExpression(`document.querySelector('${getFindPanelSelector()} input[name=search]').select()`);
    await dispatchKeyPress(KeyName.Enter);
    // Step: the editor holds the found match as its text selection.
    assert.equal(await executeExpression("codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd)"), "Old label");
    // Step: the first Escape closes the find box and keeps the selected block.
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await countFindPanels(), 0);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
    // Step: the second Escape clears the selected block.
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await executeExpression("selectedEditorNodeId"), null);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_escape_in_the_find_panel_closes_only_the_panel", assertEscapeInTheFindPanelClosesOnlyThePanel);
    test("test_second_escape_after_the_find_panel_closes_clears_the_selected_block", assertSecondEscapeAfterTheFindPanelClosesClearsTheSelectedBlock);
    test("test_second_escape_clears_the_selected_block_when_a_found_match_is_selected", assertSecondEscapeClearsTheSelectedBlockWhenAFoundMatchIsSelected);
}

if (import.meta.main) {
    main();
}
