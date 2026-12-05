import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

async function selectNodeInSource(id: string) {
    const source = 'flowchart TD\n  B_A["Alpha"]\n  Q_D{"Pick?"}\n  B_A --> Q_D';
    await resetEditorFixture();
    await setEditorSource(source);
    await waitForRender();
    await dispatchNodeClick(id);
    await executeExpression('window.editorActionPromise');
}

async function readInspectorState(): Promise<{ isHidden: boolean; title: string; text: string; isWalkBackDisabled: boolean }> {
    const json = await executeExpression<string>(`JSON.stringify({
        isHidden: document.getElementById('nodeInspector').hidden,
        title: document.getElementById('nodeInspectorTitle').textContent,
        text: document.getElementById('nodeTextInput').value,
        isWalkBackDisabled: document.getElementById('walkBackBtn').disabled,
    })`);
    return JSON.parse(json);
}

async function assertInspectorShowsTitleAndTextOfSelectedBlock() {
    // Scenario: selecting a block with a parent fills the inspector fields.  Steps: the block Q_D is selected.
    await selectNodeInSource('Q_D');
    // the inspector is shown with the decision title and the block text.
    const inspectorState = await readInspectorState();
    assert.equal(inspectorState.isHidden, false);
    assert.equal(inspectorState.title, 'Decision block');
    assert.equal(inspectorState.text, 'Pick?');
}

async function assertWalkBackIsEnabledOnlyForBlockWithParent() {
    // Scenario: the Walk back button follows whether an arrow points to the selected block.  Steps: the block Q_D, which has a parent, is selected. The button is enabled.
    await selectNodeInSource('Q_D');
    assert.equal((await readInspectorState()).isWalkBackDisabled, false);
    // the block B_A, which has no parent, is selected. The button is disabled.
    await dispatchNodeClick('B_A');
    await executeExpression('window.editorActionPromise');
    assert.equal((await readInspectorState()).isWalkBackDisabled, true);
}

async function assertInspectorIsHiddenWhenNoBlockIsSelected() {
    // Scenario: clearing the selection hides the inspector and empties the text field.  Steps: a block is selected, then the selection is cleared.
    await selectNodeInSource('Q_D');
    await executeExpression('window.selectEditorNode(null)');
    // the inspector is hidden and the text field is empty.
    const inspectorState = await readInspectorState();
    assert.equal(inspectorState.isHidden, true);
    assert.equal(inspectorState.text, '');
}

test('test_renderNodeInspector_shows_title_and_text_of_the_selected_block', assertInspectorShowsTitleAndTextOfSelectedBlock);
test('test_renderNodeInspector_enables_walk_back_only_for_a_block_with_a_parent', assertWalkBackIsEnabledOnlyForBlockWithParent);
test('test_renderNodeInspector_hides_the_inspector_when_no_block_is_selected', assertInspectorIsHiddenWhenNoBlockIsSelected);
