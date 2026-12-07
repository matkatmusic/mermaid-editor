import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getTwoBlockSource() {
    return 'flowchart TD\n  B_A["Alpha"]\n  B_B["Beta"]\n  B_A --> B_B';
}

async function loadTwoBlockSource() {
    await resetEditorFixture();
    await setEditorSource(getTwoBlockSource());
}

async function dispatchShiftMouseDownOnOutput() {
    return executeExpression<boolean>("(() => { const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, shiftKey: true }); document.getElementById('output').dispatchEvent(event); return event.defaultPrevented; })()");
}

async function dispatchPlainMouseDownOnOutput() {
    return executeExpression<boolean>("(() => { const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); document.getElementById('output').dispatchEvent(event); return event.defaultPrevented; })()");
}

async function assertClickingABlockSelectsIt() {
    // Scenario: a plain click on a block makes it the selected block.  Steps: the source has two blocks.
    await loadTwoBlockSource();
    // click the first block.
    await dispatchNodeClick("B_A");
    await executeExpression("window.editorActionPromise");
    // the first block is the selected block.
    assert.equal(await executeExpression("state.selectedEditorNodeId"), "B_A");
}

async function assertClickingAnotherBlockMovesTheSelection() {
    // Scenario: a plain click on a second block moves the selection to that block.
    // Steps: the source has two blocks and the first is selected.
    await loadTwoBlockSource();
    await dispatchNodeClick("B_A");
    await executeExpression("window.editorActionPromise");
    // click the second block.
    await dispatchNodeClick("B_B");
    await executeExpression("window.editorActionPromise");
    // the second block is the selected block.
    assert.equal(await executeExpression("state.selectedEditorNodeId"), "B_B");
}

async function assertShiftMouseDownOnTheOutputIsPrevented() {
    // Scenario: a shift mouse-down on the output stops the browser from extending the text selection.
    // The mouse-down event is cancelled.
    assert.equal(await dispatchShiftMouseDownOnOutput(), true);
}

async function assertPlainMouseDownOnTheOutputIsNotPrevented() {
    // Scenario: a mouse-down without shift keeps the default browser action.  the mouse-down event is not cancelled.
    assert.equal(await dispatchPlainMouseDownOnOutput(), false);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_a_block_selects_it", assertClickingABlockSelectsIt);
    test("test_clicking_another_block_moves_the_selection", assertClickingAnotherBlockMovesTheSelection);
    test("test_shift_mouse_down_on_the_output_is_prevented", assertShiftMouseDownOnTheOutputIsPrevented);
    test("test_plain_mouse_down_on_the_output_is_not_prevented", assertPlainMouseDownOnTheOutputIsNotPrevented);
}

if (import.meta.main) {
    main();
}
