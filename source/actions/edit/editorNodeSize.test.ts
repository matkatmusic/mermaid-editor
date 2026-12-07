import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { getBody,loadSource, readSourceLines } from "../../../tests/model/nodeSizeHelpers.ts";

function getStartSizeLine() {
    return '  %% ==props==: {"blockId":"B_START","width":400,"height":120}';
}

async function dispatchDoubleClickOutsideNodeText(id: string) {
    await executeExpression(`(() => {
        const node = document.querySelector('[id*="flowchart-${id}-"]');
        const nodeBox = node.getBoundingClientRect();
        node.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: nodeBox.left + 1, clientY: nodeBox.top + 1 }));
    })()`);
    await executeExpression("window.editorActionPromise");
}

async function assertSetNodeSizeWritesSizeLineAboveNode() {
    // Scenario: setNodeSize puts one props line with the width and height above the node line.
    await loadSource(getBody());
    await executeExpression("window.setNodeSize('B_START', 400, 120); window.editorActionPromise");
    // the line above B_START is the props line with the new size.
    const lines = await readSourceLines();
    assert.equal(lines[lines.indexOf('  B_START["Start"]') - 1], getStartSizeLine());
}

async function assertResetNodeSizeRemovesSizeLine() {
    // Scenario: a double click outside the text of a sized node removes its size line.
    await loadSource(getBody());
    await executeExpression("window.setNodeSize('B_START', 400, 120); window.editorActionPromise");
    await dispatchDoubleClickOutsideNodeText("B_START");
    // no props line is left in the source.
    const sourceLines = await readSourceLines();
    const sizeLines: string[] = [];
    for (const line of sourceLines) {
        const isSizeLine = line.includes("==props==");
        if (isSizeLine) {
            sizeLines.push(line);
        }
    }
    assert.deepEqual(sizeLines, []);
}

async function assertResetNodeSizeWithoutSizeLineAddsNoHistoryStep() {
    // Scenario: a double click outside the text of an automatic node changes nothing.
    await loadSource(getBody());
    const historyLengthBefore = await executeExpression<number>("editorHistory.length");
    await dispatchDoubleClickOutsideNodeText("B_START");
    // the history has the same number of steps.
    const historyLengthAfter = await executeExpression<number>("editorHistory.length");
    assert.equal(historyLengthAfter, historyLengthBefore);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_set_node_size_writes_the_size_line_above_the_node", assertSetNodeSizeWritesSizeLineAboveNode);
    test("test_reset_node_size_removes_the_size_line", assertResetNodeSizeRemovesSizeLine);
    test("test_reset_node_size_without_a_size_line_adds_no_history_step", assertResetNodeSizeWithoutSizeLineAddsNoHistoryStep);
}

if (import.meta.main) {
    main();
}
