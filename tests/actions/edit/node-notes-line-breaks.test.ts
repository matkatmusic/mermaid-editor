import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, dispatchShiftEnterKeyPress } from "../../real-input.ts";
import { getSourceLines, dispatchEnterKeyAndWaitForEditorWrite, selectNodeAndFocusBox } from "./node-text-line-breaks-helpers.ts";

async function getPropsLines(): Promise<string[]> {
    const lines = await getSourceLines();
    const propsLines: string[] = [];
    for (const line of lines) {
        const isPropsLine = line.includes("==props==");
        if (isPropsLine) {
            propsLines.push(line);
        }
    }
    return propsLines;
}

async function assertShiftEnterInNotesAddsALineBreakAndDoesNotWrite() {
    await selectNodeAndFocusBox("B_A", "nodeNotesInput");
    await send("Input.insertText", { text: "One" });
    await dispatchShiftEnterKeyPress();
    await send("Input.insertText", { text: "Two" });
    assert.equal(await executeExpression("document.getElementById('nodeNotesInput').value"), "One\nTwo");
    const propsLines = await getPropsLines();
    assert.equal(propsLines.length, 0);
}

async function assertEnterInNotesWritesTheNoteAsOneLineWithBr() {
    await selectNodeAndFocusBox("B_A", "nodeNotesInput");
    await send("Input.insertText", { text: "One" });
    await dispatchShiftEnterKeyPress();
    await send("Input.insertText", { text: "Two" });
    await dispatchEnterKeyAndWaitForEditorWrite();
    const lines = await getSourceLines();
    const noteLines = await getPropsLines();
    assert.deepEqual(noteLines, ['  %% ==props==: {"blockId":"B_A","note":"One<br/>Two"}']);
    assert.equal(lines[lines.indexOf(noteLines[0]) + 1], '  B_A["Alpha"]');
    assert.equal(await executeExpression("document.getElementById('nodeNotesInput').value"), "One\nTwo");
}

async function assertNotesBoxShowsBrAsALineBreakAfterReselectingAndASecondEditDoesNotDoubleIt() {
    await selectNodeAndFocusBox("B_A", "nodeNotesInput");
    await send("Input.insertText", { text: "One" });
    await dispatchShiftEnterKeyPress();
    await send("Input.insertText", { text: "Two" });
    await dispatchEnterKeyAndWaitForEditorWrite();
    await dispatchMouseClickOnNode("B_B");
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    assert.equal(await executeExpression("document.getElementById('nodeNotesInput').value"), "One\nTwo");
    await executeExpression("(() => { const box = document.getElementById('nodeNotesInput'); box.focus(); box.setSelectionRange(box.value.length, box.value.length); })()");
    await send("Input.insertText", { text: "!" });
    await dispatchEnterKeyAndWaitForEditorWrite();
    const noteLines = await getPropsLines();
    assert.deepEqual(noteLines, ['  %% ==props==: {"blockId":"B_A","note":"One<br/>Two!"}']);
}

async function assertPastedTextWithLineBreaksInNotesIsWrittenWithBr() {
    await selectNodeAndFocusBox("B_A", "nodeNotesInput");
    await send("Input.insertText", { text: "Red\nBlue" });
    await dispatchEnterKeyAndWaitForEditorWrite();
    const noteLines = await getPropsLines();
    assert.deepEqual(noteLines, ['  %% ==props==: {"blockId":"B_A","note":"Red<br/>Blue"}']);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_shift_enter_in_notes_adds_a_line_break_and_does_not_write", assertShiftEnterInNotesAddsALineBreakAndDoesNotWrite);
    test("test_enter_in_notes_writes_the_note_as_one_line_with_br", assertEnterInNotesWritesTheNoteAsOneLineWithBr);
    test("test_notes_box_shows_br_as_a_line_break_after_reselecting_and_a_second_edit_does_not_double_it", assertNotesBoxShowsBrAsALineBreakAfterReselectingAndASecondEditDoesNotDoubleIt);
    test("test_pasted_text_with_line_breaks_in_notes_is_written_with_br", assertPastedTextWithLineBreaksInNotesIsWrittenWithBr);
}

if (import.meta.main) {
    main();
}
