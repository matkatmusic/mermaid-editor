import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeDblclick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const SIZE_LINE = '%% ==props==: {"blockId":"B_A","width":300,"height":120}';
const SIZED_BLOCK = `flowchart TD\n  B_A["A"]\n${SIZE_LINE}`;

async function dispatchDblclickOnBlockCorner(id: string) {
    await executeExpression(`(() => {
        const node = document.querySelector('[id*="flowchart-${id}-"]');
        const nodeBox = node.getBoundingClientRect();
        node.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: nodeBox.left + 1, clientY: nodeBox.top + 1 }));
    })()`);
    await executeExpression('window.editorActionPromise');
}

test("test_double_click_on_the_block_text_focuses_the_node_text_input", async () => {
    // Scenario: a double click on the text of a block puts the cursor in the Node text field.
    await resetEditorFixture();
    await setEditorSource(SIZED_BLOCK);
    // double click the middle of the text of block B_A.
    await dispatchNodeDblclick("B_A");
    // the Node text field has the focus.
    const isFocused = await executeExpression<boolean>(`document.activeElement === document.getElementById('nodeTextInput')`);
    assert.equal(isFocused, true);
});

test("test_double_click_outside_the_block_text_removes_the_size_line", async () => {
    // Scenario: a double click on the block outside its text gives the block its automatic size.
    await resetEditorFixture();
    await setEditorSource(SIZED_BLOCK);
    // the source has a size line for B_A.
    assert.ok((await executeExpression<string>('codeBox.value')).includes(SIZE_LINE));
    // double click the corner of block B_A, outside its text.
    await dispatchDblclickOnBlockCorner("B_A");
    // the size line is gone.
    const source = await executeExpression<string>('codeBox.value');
    assert.equal(source.includes(SIZE_LINE), false);
});
