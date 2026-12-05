import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { BODY, loadSource, readSourceLines } from "../../../tests/model/node-size-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const START_SIZE_LINE = '  %% ==props==: {"blockId":"B_START","width":400,"height":120}';

async function dispatchDoubleClickOutsideNodeText(id: string) {
    await executeExpression(`(() => {
        const node = document.querySelector('[id*="flowchart-${id}-"]');
        const nodeBox = node.getBoundingClientRect();
        node.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: nodeBox.left + 1, clientY: nodeBox.top + 1 }));
    })()`);
    await executeExpression("window.editorActionPromise");
}

test("test_set_node_size_writes_the_size_line_above_the_node", async () => {
    // Scenario: setNodeSize puts one props line with the width and height above the node line.
    await loadSource(BODY);
    await executeExpression("window.setNodeSize('B_START', 400, 120); window.editorActionPromise");
    // the line above B_START is the props line with the new size.
    const lines = await readSourceLines();
    assert.equal(lines[lines.indexOf('  B_START["Start"]') - 1], START_SIZE_LINE);
});

test("test_reset_node_size_removes_the_size_line", async () => {
    // Scenario: a double click outside the text of a sized node removes its size line.
    await loadSource(BODY);
    await executeExpression("window.setNodeSize('B_START', 400, 120); window.editorActionPromise");
    await dispatchDoubleClickOutsideNodeText("B_START");
    // no props line is left in the source.
    const sizeLines = (await readSourceLines()).filter((line) => line.includes("==props=="));
    assert.deepEqual(sizeLines, []);
});

test("test_reset_node_size_without_a_size_line_adds_no_history_step", async () => {
    // Scenario: a double click outside the text of an automatic node changes nothing.
    await loadSource(BODY);
    const historyLengthBefore = await executeExpression<number>("editorHistory.length");
    await dispatchDoubleClickOutsideNodeText("B_START");
    // the history has the same number of steps.
    const historyLengthAfter = await executeExpression<number>("editorHistory.length");
    assert.equal(historyLengthAfter, historyLengthBefore);
});
