import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeDblclick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getSizeLine() {
    return '%% ==props==: {"blockId":"B_A","width":300,"height":120}';
}

function getSizedBlock() {
    return `flowchart TD\n  B_A["A"]\n${getSizeLine()}`;
}

async function dispatchDblclickOnBlockCorner(id: string) {
    await executeExpression(`(() => {
        const node = document.querySelector('[id*="flowchart-${id}-"]');
        const nodeBox = node.getBoundingClientRect();
        node.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: nodeBox.left + 1, clientY: nodeBox.top + 1 }));
    })()`);
    await executeExpression('window.editorActionPromise');
}

async function assertDoubleClickOnTheBlockTextFocusesTheNodeTextInput() {
    // Scenario: a double click on the text of a block puts the cursor in the Node text field.
    await resetEditorFixture();
    await setEditorSource(getSizedBlock());
    // double click the middle of the text of block B_A.
    await dispatchNodeDblclick("B_A");
    // the Node text field has the focus.
    const isFocused = await executeExpression<boolean>(`document.activeElement === document.getElementById('nodeTextInput')`);
    assert.equal(isFocused, true);
}

async function assertDoubleClickOutsideTheBlockTextRemovesTheSizeLine() {
    // Scenario: a double click on the block outside its text gives the block its automatic size.
    await resetEditorFixture();
    await setEditorSource(getSizedBlock());
    // the source has a size line for B_A.
    assert.ok((await executeExpression<string>('codeBox.value')).includes(getSizeLine()));
    // double click the corner of block B_A, outside its text.
    await dispatchDblclickOnBlockCorner("B_A");
    // the size line is gone.
    const source = await executeExpression<string>('codeBox.value');
    assert.equal(source.includes(getSizeLine()), false);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_double_click_on_the_block_text_focuses_the_node_text_input", assertDoubleClickOnTheBlockTextFocusesTheNodeTextInput);
    test("test_double_click_outside_the_block_text_removes_the_size_line", assertDoubleClickOutsideTheBlockTextRemovesTheSizeLine);
}

if (import.meta.main) {
    main();
}
