import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { KeyName, Modifier, dispatchKeyPress } from "../../realInput.ts";
import { countFindPanels, getFindPanelSelector, openFindPanelFromSource, resetEditorForFindTest, fillFindField } from "./sourceFindHelpers.ts";

async function assertCommandFInTheSourceEditorOpensTheFindPanel() {
    // Scenario: Cmd-F with the cursor in the drawer opens only the drawer find box.
    await resetEditorForFindTest();
    await openFindPanelFromSource();
    assert.equal(await countFindPanels(), 1);
    assert.equal(await executeExpression(`document.activeElement === document.querySelector('${getFindPanelSelector()} input[name=search]')`), true);
}

async function assertCommandFOutsideTheSourceEditorFocusesTheHeaderSearchBox() {
    // Scenario: Cmd-F in every other place goes to the search box of the page header.
    await resetEditorForFindTest();
    await executeExpression("document.activeElement.blur()");
    await dispatchKeyPress(KeyName.F, Modifier.Meta);
    assert.equal(await executeExpression("document.activeElement.id"), "searchInput");
    assert.equal(await countFindPanels(), 0);
}

async function assertReplaceAllInTheFindPanelChangesTheSourceAndRedrawsTheDiagram() {
    // Scenario: a replace in the find box is a text change of the user.
    await resetEditorForFindTest();
    await openFindPanelFromSource();
    await fillFindField("search", "Old label");
    await fillFindField("replace", "New label");
    await executeExpression(`document.querySelector('${getFindPanelSelector()} button[name=replaceAll]').click()`);
    assert.equal(await executeExpression("codeBox.value.includes('New label') && !codeBox.value.includes('Old label')"), true);
    await waitForExpression("document.querySelector('#diagram').textContent.includes('New label')");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_command_f_in_the_source_editor_opens_the_find_panel", assertCommandFInTheSourceEditorOpensTheFindPanel);
    test("test_command_f_outside_the_source_editor_focuses_the_header_search_box", assertCommandFOutsideTheSourceEditorFocusesTheHeaderSearchBox);
    test("test_replace_all_in_the_find_panel_changes_the_source_and_redraws_the_diagram", assertReplaceAllInTheFindPanelChangesTheSourceAndRedrawsTheDiagram);
}

if (import.meta.main) {
    main();
}
