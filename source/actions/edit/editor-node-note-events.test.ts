import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const SOURCE = 'flowchart TD\n  B_A["Alpha"]\n  Q_D{"Pick?"}\n  B_A --> Q_D';

async function selectNodeInSource(id: string) {
    await resetEditorFixture();
    await setEditorSource(SOURCE);
    await dispatchNodeClick(id);
    await executeExpression('window.editorActionPromise');
}

test('test_note_box_change_writes_the_note_into_the_props_line', async () => {
    // Scenario: a change event on the notes box writes the note as a props line.  Steps: a block is selected.
    await selectNodeInSource('B_A');
    // the notes box holds "Hello" and fires a change event.
    await executeExpression("(() => { const box = document.getElementById('nodeNotesInput'); box.value = 'Hello'; box.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()");
    // the source has a props line with the note for the block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('"blockId":"B_A","note":"Hello"'));
});

test('test_note_box_shift_enter_does_not_write_the_note', async () => {
    // Scenario: Shift+Enter in the notes box adds a line break and does not write the note.  Steps: a block is selected.
    await selectNodeInSource('B_A');
    // the notes box holds "Hello" and Shift+Enter is pressed.
    await executeExpression("(() => { const box = document.getElementById('nodeNotesInput'); box.value = 'Hello'; box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, bubbles: true, cancelable: true })); return window.editorActionPromise; })()");
    // the source has no note for the block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(!source.includes('"note":"Hello"'));
});

test('test_escape_key_clears_the_selected_block', async () => {
    // Scenario: pressing Escape on the page clears the selected block.  Steps: a block is selected.
    await selectNodeInSource('B_A');
    // Escape is pressed on the page.
    await executeExpression("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))");
    // no block is selected.
    const selectedId = await executeExpression<string | null>('state.selectedEditorNodeId');
    assert.equal(selectedId, null);
});
