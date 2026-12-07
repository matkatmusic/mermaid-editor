import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSourceText, loadSource, containsLineIncluding, findClickPoint, dispatchDoubleClickWithMouse, readSourceLines } from "./nodeSizeResetDoubleClickSetup.ts";

function getSizeLineBOne(): string {
    return '%% ==props==: {"blockId":"B_ONE","width":500,"height":150}';
}
// The automatic box is the text box plus 4 px on each side.
function getAutomaticPaddingPixels(): number {
    return 8;
}
function getTolerancePixels(): number {
    return 1.5;
}
// async function readBoxAndTextBox(id: string, shapeTag: string) {
async function readBoxAndTextBox(id: string, shapeTag: string): Promise<{ width: number; height: number; textWidth: number; textHeight: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        const shapeBox = node.querySelector('${shapeTag}').getBoundingClientRect();
        const textBox = node.querySelector('.nodeLabel div').getBoundingClientRect();
        return { width: shapeBox.width, height: shapeBox.height, textWidth: textBox.width, textHeight: textBox.height };
    })())`));
}
// The first click selects the node; the save changes only the metadata block.
async function readDiagramPart(): Promise<string> {
    const sourceLines = await readSourceLines();
    return sourceLines.slice(0, getSourceText().split("\n").length).join("\n");
}

async function assertDoubleClickOutsideTheTextOfASizedBlockRemovesItsSizeLine() {
    await loadSource([getSizeLineBOne()]);
    await dispatchDoubleClickWithMouse(await findClickPoint("B_ONE", "empty"));
    const lines = await readSourceLines();
    assert.ok(!containsLineIncluding(lines, '"blockId":"B_ONE"'), lines.join("|"));
    const measured = await readBoxAndTextBox("B_ONE", "rect");
    console.log(`MEASURED after reset: ${JSON.stringify(measured)}`);
    assert.ok(Math.abs(measured.width - (measured.textWidth + getAutomaticPaddingPixels())) < getTolerancePixels(), JSON.stringify(measured));
    assert.ok(Math.abs(measured.height - (measured.textHeight + getAutomaticPaddingPixels())) < getTolerancePixels(), JSON.stringify(measured));
}

async function assertDoubleClickOutsideTheTextDoesNotOpenTheNodeTextEditor() {
    await loadSource([getSizeLineBOne()]);
    await dispatchDoubleClickWithMouse(await findClickPoint("B_ONE", "empty"));
    assert.notEqual(await executeExpression("document.activeElement.id"), "nodeTextInput");
}

async function assertUndoRestoresTheSizeLineAndRedoRemovesItAgain() {
    await loadSource([getSizeLineBOne()]);
    await dispatchDoubleClickWithMouse(await findClickPoint("B_ONE", "empty"));
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    // await waitMilliseconds(600);
    assert.ok((await readSourceLines()).includes(getSizeLineBOne()));
    await executeExpression("window.applyEditorRedo(); window.editorActionPromise");
    // await waitMilliseconds(600);
    assert.ok(!containsLineIncluding(await readSourceLines(), '"blockId":"B_ONE"'));
}

async function assertDoubleClickOnTheTextKeepsTheSizeLineAndOpensTheNodeTextEditor() {
    await loadSource([getSizeLineBOne()]);
    await dispatchDoubleClickWithMouse(await findClickPoint("B_ONE", "text"));
    assert.ok((await readSourceLines()).includes(getSizeLineBOne()));
    assert.equal(await executeExpression("document.activeElement.id"), "nodeTextInput");
}

async function assertDoubleClickOutsideTheTextOfAnUnsizedBlockChangesNothingAndAddsNoUndoStep() {
    await loadSource([]);
    const historyLengthBefore = await executeExpression("editorHistory.length");
    await dispatchDoubleClickWithMouse(await findClickPoint("B_ONE", "padding"));
    assert.equal(await readDiagramPart(), getSourceText());
    assert.equal(await executeExpression("editorHistory.length"), historyLengthBefore);
    assert.notEqual(await executeExpression("document.activeElement.id"), "nodeTextInput");
}

function registerNodeSizeResetDoubleClickTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_double_click_outside_the_text_of_a_sized_block_removes_its_size_line_and_draws_the_automatic_box", assertDoubleClickOutsideTheTextOfASizedBlockRemovesItsSizeLine);
    test("test_double_click_outside_the_text_does_not_open_the_node_text_editor", assertDoubleClickOutsideTheTextDoesNotOpenTheNodeTextEditor);
    test("test_undo_restores_the_size_line_after_the_reset_and_redo_removes_it_again", assertUndoRestoresTheSizeLineAndRedoRemovesItAgain);
    test("test_double_click_on_the_text_keeps_the_size_line_and_opens_the_node_text_editor", assertDoubleClickOnTheTextKeepsTheSizeLineAndOpensTheNodeTextEditor);
    test("test_double_click_outside_the_text_of_a_block_without_a_size_line_changes_nothing_and_adds_no_undo_step", assertDoubleClickOutsideTheTextOfAnUnsizedBlockChangesNothingAndAddsNoUndoStep);
}

describe("node size reset double click", registerNodeSizeResetDoubleClickTests);
