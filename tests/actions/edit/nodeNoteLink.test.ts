import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, send, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";

// The note of B_A ends the file. The note of B_B sits directly above B_A.
function getSource(): string {
    return [
        "flowchart TD",
        '  %% ==props==: {"blockId":"B_B","note":"note of beta"}',
        '  B_A["Alpha"]',
        '  B_B["Beta"]',
        "  B_A --> B_B",
        '  %% ==props==: {"blockId":"B_A","note":"keep the word B_A"}',
    ].join("\n");
}

async function openSourceAndSelectAlpha() {
    await resetEditorFixture();
    await setEditorSource(getSource());
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
}

async function replaceTextInBoxAndPressEnter(boxId: string, text: string) {
    await executeExpression(`(() => { const box = document.getElementById('${boxId}'); box.focus(); box.select(); })()`);
    await send("Input.insertText", { text });
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
}

function filterLinesNamingBlockA(lines: string[]): string[] {
    const blockALines: string[] = [];
    for (const line of lines) {
        const namesBlockA = line.includes('"blockId":"B_A"');
        if (namesBlockA)
            blockALines.push(line);
    }
    return blockALines;
}

async function assertNotesBoxShowsNoteOfSelectedBlock() {
    await openSourceAndSelectAlpha();
    assert.equal(await executeExpression("document.getElementById('nodeNotesInput').value"), "keep the word B_A");
}

async function assertWritingNoteReplacesOnlyNoteLinesOfBlock() {
    // Step: write a new note for B_A.
    await openSourceAndSelectAlpha();
    await replaceTextInBoxAndPressEnter("nodeNotesInput", "new text");
    // Step: the old note line of B_A is gone, the new one is above B_A, and the note of B_B stays.
    // const lines: string[] = (await executeExpression("codeBox.value")).split("\n");
    const lines: string[] = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.deepEqual(lines.slice(0, 5), [
        "flowchart TD",
        '  %% ==props==: {"blockId":"B_B","note":"note of beta"}',
        '  %% ==props==: {"blockId":"B_A","note":"new text"}',
        '  B_A["Alpha"]',
        '  B_B["Beta"]',
    ]);
    assert.equal(filterLinesNamingBlockA(lines).length, 1, lines.join("|"));
}

async function assertRenamingBlockRenamesBlockIdButNotNoteText() {
    // Step: rename B_A to B_FIRST in the Node Name box.
    await openSourceAndSelectAlpha();
    await replaceTextInBoxAndPressEnter("nodeNameInput", "FIRST");
    // Step: the note line names B_FIRST and keeps the words of the user.
    const source: string = await executeExpression("codeBox.value");
    assert.ok(source.includes('  %% ==props==: {"blockId":"B_FIRST","note":"keep the word B_A"}'), source);
}

function registerNodeNoteLinkTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_notes_box_shows_the_note_that_names_the_selected_block", assertNotesBoxShowsNoteOfSelectedBlock);
    test("test_writing_a_note_replaces_only_the_note_lines_of_that_block", assertWritingNoteReplacesOnlyNoteLinesOfBlock);
    test("test_renaming_a_block_renames_the_block_id_in_its_props_line_but_not_the_note_text", assertRenamingBlockRenamesBlockIdButNotNoteText);
}

describe("node note link", registerNodeNoteLinkTests);
