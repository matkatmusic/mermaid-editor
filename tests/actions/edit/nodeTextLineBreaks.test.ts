import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, dispatchShiftEnterKeyPress } from "../../real-input.ts";
import { getSourceLines, dispatchEnterKeyAndWaitForEditorWrite, selectNodeAndFocusBox } from "./node-text-line-breaks-helpers.ts";

async function insertOneShiftEnterTwoIntoNodeText() {
    await selectNodeAndFocusBox("B_A", "nodeTextInput");
    await send("Input.insertText", { text: "One" });
    await dispatchShiftEnterKeyPress();
    await send("Input.insertText", { text: "Two" });
}

async function assertShiftEnterInNodeTextAddsALineBreakAndDoesNotWrite() {
    // Scenario: type One, Shift-Enter, type Two in Node text.
    await insertOneShiftEnterTwoIntoNodeText();
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "One\nTwo");
    assert.ok((await getSourceLines()).includes('  B_A["Alpha"]'));
}

async function assertEnterWritesTheLineBreakAsBrOnOneSourceLine() {
    await insertOneShiftEnterTwoIntoNodeText();
    await dispatchEnterKeyAndWaitForEditorWrite();
    assert.ok((await getSourceLines()).includes('  B_A["One<br/>Two"]'));
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.equal(await executeExpression(`document.querySelectorAll('#diagram [id*="flowchart-B_A-"] br').length`), 1);
}

async function assertNodeTextBoxShowsBrAsALineBreakAndASecondEditDoesNotDoubleIt() {
    await insertOneShiftEnterTwoIntoNodeText();
    await dispatchEnterKeyAndWaitForEditorWrite();
    // Step: select another node, then select B_A again.
    await dispatchMouseClickOnNode("B_B");
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "One\nTwo");
    // Step: add "!" at the end and write.
    await executeExpression("(() => { const box = document.getElementById('nodeTextInput'); box.focus(); box.setSelectionRange(box.value.length, box.value.length); })()");
    await send("Input.insertText", { text: "!" });
    await dispatchEnterKeyAndWaitForEditorWrite();
    const lines = await getSourceLines();
    assert.ok(lines.includes('  B_A["One<br/>Two!"]'), lines.join("|"));
    const brPattern = /<br\/>/g;
    const brMatches = [...lines.join("\n").matchAll(brPattern)];
    assert.equal(brMatches.length, 1);
}

async function assertPastedTextWithLineBreaksIsWrittenWithBr() {
    await selectNodeAndFocusBox("B_A", "nodeTextInput");
    await send("Input.insertText", { text: "Red\nBlue" });
    await dispatchEnterKeyAndWaitForEditorWrite();
    const lines = await getSourceLines();
    assert.ok(lines.includes('  B_A["Red<br/>Blue"]'), lines.join("|"));
}

function registerNodeTextLineBreakTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_shift_enter_in_node_text_adds_a_line_break_and_does_not_write", assertShiftEnterInNodeTextAddsALineBreakAndDoesNotWrite);
    test("test_enter_writes_the_line_break_as_br_on_one_source_line", assertEnterWritesTheLineBreakAsBrOnOneSourceLine);
    test("test_node_text_box_shows_br_as_a_line_break_and_a_second_edit_does_not_double_it", assertNodeTextBoxShowsBrAsALineBreakAndASecondEditDoesNotDoubleIt);
    test("test_pasted_text_with_line_breaks_is_written_with_br", assertPastedTextWithLineBreaksIsWrittenWithBr);
}

describe("node text line breaks", registerNodeTextLineBreakTests);
