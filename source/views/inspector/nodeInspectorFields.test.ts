import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

async function selectNodeInSource(id: string) {
    const source = 'flowchart TD\n  B_A["Alpha"]\n  Q_D{"Pick?"}\n  B_A --> Q_D';
    await resetEditorFixture();
    await setEditorSource(source);
    await waitForRender();
    await dispatchNodeClick(id);
    await executeExpression('window.editorActionPromise');
}

async function readInspectorState(): Promise<{ isHidden: boolean; title: string; text: string }> {
    const json = await executeExpression<string>(`JSON.stringify({
        isHidden: document.getElementById('nodeInspector').hidden,
        title: document.getElementById('nodeInspectorTitle').textContent,
        text: document.getElementById('nodeTextInput').value,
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

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_renderNodeInspector_shows_title_and_text_of_the_selected_block', assertInspectorShowsTitleAndTextOfSelectedBlock);
}

if (import.meta.main) {
    main();
}
