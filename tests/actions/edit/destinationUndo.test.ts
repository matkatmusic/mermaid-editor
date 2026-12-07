import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { selectDestination } from "../../inspectorHelpers.ts";

async function renameNodeAThenChooseDestinationAndGetSource() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  Q_C{"C"}\n  B_A --> B_B\n  B_B --> Q_C');
    await dispatchNodeClick('B_A');
    await executeExpression("document.getElementById('nodeTextInput').value = 'Renamed A'");
    await selectDestination('Q_C');
    // let source = await executeExpression('codeBox.value');
    return executeExpression<string>('codeBox.value');
}

async function applyEditorUndoAndGetSource() {
    await executeExpression('window.applyEditorUndo(); window.editorActionPromise');
    // source = await executeExpression('codeBox.value');
    return executeExpression<string>('codeBox.value');
}

async function assertDirtyTextThenDestinationCreatesTwoOrderedUndoEntries() {
    let source = await renameNodeAThenChooseDestinationAndGetSource();
    assert.ok(source.includes('B_A["Renamed A"]'));
    assert.ok(source.includes('B_A --> Q_C'));
    source = await applyEditorUndoAndGetSource();
    assert.ok(source.includes('B_A["Renamed A"]'));
    assert.ok(source.includes('B_A --> B_B'));
    source = await applyEditorUndoAndGetSource();
    assert.ok(source.includes('B_A["A"]'));
    assert.ok(source.includes('B_A --> B_B'));
    await assertEditorSourceIsSavedAndValid();
}

function registerDestinationUndoTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_dirty_text_then_destination_creates_two_ordered_undo_entries", assertDirtyTextThenDestinationCreatesTwoOrderedUndoEntries);
}

describe("destination undo", registerDestinationUndoTests);
