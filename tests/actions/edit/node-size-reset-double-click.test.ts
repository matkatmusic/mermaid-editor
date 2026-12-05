import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getSourceText(): string {
    return [
        "flowchart TD",
        '  B_ONE["Short"]',
        '  Q_ONE{{"Does it work?"}}',
        '  Q_CHOICE_ONE_Y["Yes"]',
        '  Q_CHOICE_ONE_N["No"]',
        "  B_ONE --> Q_ONE",
        "  Q_ONE --> Q_CHOICE_ONE_Y",
        "  Q_ONE --> Q_CHOICE_ONE_N",
    ].join("\n");
}
function getSizeLineBOne(): string {
    return '%% ==props==: {"blockId":"B_ONE","width":500,"height":150}';
}
function getSizeAndAlignLineQOne(): string {
    return '%% ==props==: {"blockId":"Q_ONE","alignment":"center","justification":"left","width":600,"height":160}';
}
function getAlignLineQOne(): string {
    return '%% ==props==: {"blockId":"Q_ONE","alignment":"center","justification":"left"}';
}
// The automatic box is the text box plus 4 px on each side.
function getAutomaticPaddingPixels(): number {
    return 8;
}
function getTolerancePixels(): number {
    return 1.5;
}
async function loadSource(extraLines: string[]) {
    await resetEditorFixture();
    await setEditorSource([getSourceText(), ...extraLines].join("\n"));
    // await waitMilliseconds(700);
}
function containsLineIncluding(lines: string[], text: string): boolean {
    for (const line of lines) {
        const lineIncludesText = line.includes(text);
        if (lineIncludesText)
            return true;
    }
    return false;
}
interface Point { x: number; y: number }
// Points to double click: inside the shape edge, at the text middle, or in the padding.
async function findClickPoint(id: string, place: "empty" | "text" | "padding"): Promise<Point> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const shapeBox = node.querySelector('rect, polygon').getBoundingClientRect();
        const textBox = node.querySelector('.nodeLabel').getBoundingClientRect();
        if ('${place}' === 'empty')
            return { x: shapeBox.left + 12, y: (shapeBox.top + shapeBox.bottom) / 2 };
        if ('${place}' === 'padding')
            return { x: shapeBox.left + 2, y: (shapeBox.top + shapeBox.bottom) / 2 };
        return { x: (textBox.left + textBox.right) / 2, y: (textBox.top + textBox.bottom) / 2 };
    })())`));
}
async function dispatchDoubleClickWithMouse(point: Point) {
    for (const clickCount of [1, 2]) {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount });
        await waitMilliseconds(40);
    }
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(700);
}
async function readSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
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

async function assertDoubleClickOutsideTheTextOfAHexagonDecisionRemovesItsSizeLineAndKeepsItsAlignLine() {
    await loadSource([getSizeAndAlignLineQOne()]);
    await dispatchDoubleClickWithMouse(await findClickPoint("Q_ONE", "empty"));
    const lines = await readSourceLines();
    assert.ok(!containsLineIncluding(lines, '"width"'), lines.join("|"));
    assert.equal(lines[lines.indexOf('  Q_ONE{{"Does it work?"}}') - 1], `  ${getAlignLineQOne()}`, lines.join("|"));
    assert.notEqual(await executeExpression("document.activeElement.id"), "nodeTextInput");
}

function registerNodeSizeResetDoubleClickTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_double_click_outside_the_text_of_a_sized_block_removes_its_size_line_and_draws_the_automatic_box", assertDoubleClickOutsideTheTextOfASizedBlockRemovesItsSizeLine);
    test("test_double_click_outside_the_text_does_not_open_the_node_text_editor", assertDoubleClickOutsideTheTextDoesNotOpenTheNodeTextEditor);
    test("test_undo_restores_the_size_line_after_the_reset_and_redo_removes_it_again", assertUndoRestoresTheSizeLineAndRedoRemovesItAgain);
    test("test_double_click_on_the_text_keeps_the_size_line_and_opens_the_node_text_editor", assertDoubleClickOnTheTextKeepsTheSizeLineAndOpensTheNodeTextEditor);
    test("test_double_click_outside_the_text_of_a_block_without_a_size_line_changes_nothing_and_adds_no_undo_step", assertDoubleClickOutsideTheTextOfAnUnsizedBlockChangesNothingAndAddsNoUndoStep);
    test("test_double_click_outside_the_text_of_a_hexagon_decision_removes_its_size_line_and_keeps_its_align_line", assertDoubleClickOutsideTheTextOfAHexagonDecisionRemovesItsSizeLineAndKeepsItsAlignLine);
}

describe("node size reset double click", registerNodeSizeResetDoubleClickTests);
