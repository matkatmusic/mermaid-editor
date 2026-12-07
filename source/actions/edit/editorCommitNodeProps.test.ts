import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getSource(): string {
    return 'flowchart TD\n  B_A["Alpha"]\n  Q_D{"Pick?"}\n  B_A --> Q_D';
}

async function selectNodeInSource(id: string) {
    await resetEditorFixture();
    await setEditorSource(getSource());
    await dispatchNodeClick(id);
    await executeExpression('window.editorActionPromise');
}

async function assertUpdateNodeLevelWritesChosenLevelIntoPropsLine() {
    // Scenario: choosing level 3 in the level box writes a props line with level 3.
    // Steps: a block is selected.
    await selectNodeInSource('B_A');
    // the level box changes to 3.
    await executeExpression("(() => { const select = document.getElementById('nodeLevelSelect'); select.value = '3'; select.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()");
    // the source has a props line with level 3 for the block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('"blockId":"B_A","level":3'));
}

async function assertUpdateNodeNoteWritesTypedNoteIntoPropsLine() {
    // Scenario: a note typed in the notes box and confirmed with Enter is written as a props line.
    // Steps: a block is selected.
    await selectNodeInSource('B_A');
    // the notes box holds "Hello" and Enter is pressed.
    await executeExpression("(() => { const box = document.getElementById('nodeNotesInput'); box.value = 'Hello'; box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return window.editorActionPromise; })()");
    // the source has a props line with the note for the block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('"blockId":"B_A","note":"Hello"'));
}

async function assertUpdateDecisionShapeChangesDiamondIntoHexagon() {
    // Scenario: switching a diamond decision to hexagon rewrites only its declaration.
    // Steps: a diamond decision is selected.
    await selectNodeInSource('Q_D');
    // the decision shape switch changes to hexagon.
    await executeExpression("(() => { const shapeSwitch = document.getElementById('decisionShapeSwitch'); shapeSwitch.checked = false; shapeSwitch.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()");
    // the declaration has double braces and the label is unchanged.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_D{{"Pick?"}}'));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_update_node_level_writes_the_chosen_level_into_the_props_line', assertUpdateNodeLevelWritesChosenLevelIntoPropsLine);
    test('test_update_node_note_writes_the_typed_note_into_the_props_line', assertUpdateNodeNoteWritesTypedNoteIntoPropsLine);
    test('test_update_decision_shape_changes_a_diamond_into_a_hexagon', assertUpdateDecisionShapeChangesDiamondIntoHexagon);
}

if (import.meta.main) {
    main();
}
