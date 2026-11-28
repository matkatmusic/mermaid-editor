import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { dispatchNodeClick, findNodeLineIndex, measureSourceLineBounds, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { SCROLL_FIXTURE_NAME, scrollFixtureSource } from "../../fixtures.ts";
import { KeyName, Modifier, pressKey } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_BLOCKS = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
const TYPED_LINE = '\n  B_TYPED["Typed block"]';

async function loadScrollFixture() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${SCROLL_FIXTURE_NAME}`, { method: "PUT", body: scrollFixtureSource });
    await executeExpression(`loadDiagram(${JSON.stringify(SCROLL_FIXTURE_NAME)})`);
}

// Writes the source with no input event, so no other part of the page writes the source afterwards.
async function loadTwoBlocksAndFocusSourceEnd() {
    await resetEditorFixture();
    await executeExpression(`codeBox.value = ${JSON.stringify(TWO_BLOCKS)}; render()`);
    await executeExpression("codeBox.focus(); codeBox.setSelectionRange(codeBox.value.length, codeBox.value.length)");
}

async function readMarkedLines(): Promise<string[]> {
    const json = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#code .cm-selectedNodeLine')].map((line) => line.textContent))");
    return JSON.parse(json) as string[];
}

test("test_source_editor_shows_one_line_number_per_line", async () => {
    // Scenario: a short diagram shows the numbers 1 to the line count.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await waitForTwoFrames();
    const lineCount = await executeExpression<number>("codeBox.value.split('\\n').length");
    // Step: the editor keeps one hidden number to size the number column; it is not shown.
    const json = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].filter((element) => element.style.visibility !== 'hidden').map((element) => element.textContent))");
    assert.deepEqual(JSON.parse(json) as string[], Array.from({ length: lineCount }, (_, index) => String(index + 1)));
});

test("test_editor_line_and_line_number_are_drawn_at_12_pixels", async () => {
    // Scenario: the drawer text and its line numbers have the small font.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await waitForTwoFrames();
    // Step: read the drawn size of one text line.
    const lineSize = await executeExpression("getComputedStyle(document.querySelector('#code .cm-line')).fontSize");
    // Step: read the drawn size of one shown line number.
    const numberSize = await executeExpression("getComputedStyle([...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].find((element) => element.style.visibility !== 'hidden')).fontSize");
    assert.deepEqual([lineSize, numberSize], ["12px", "12px"]);
});

test("test_line_number_top_equals_the_line_top", async () => {
    // Scenario: each line number sits on the same height as its text line.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await waitForTwoFrames();
    // Step: both lists are in line order; the hidden number is not shown.
    const json = await executeExpression<string>("JSON.stringify((() => { const numbers = [...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].filter((element) => element.style.visibility !== 'hidden'); return [...document.querySelectorAll('#code .cm-line')].map((line, index) => Math.abs(line.getBoundingClientRect().top - numbers[index].getBoundingClientRect().top)); })())");
    const distances = JSON.parse(json) as number[];
    assert.equal(distances.length, 4);
    assert.ok(distances.every((distance) => distance <= 1), json);
});

test("test_line_number_lines_up_with_the_first_row_of_a_wrapped_line", async () => {
    // Scenario: the number of a wrapped line sits at the top of that line.
    await loadScrollFixture();
    await waitForTwoFrames();
    const wrappedIndex = await executeExpression<number>("codeBox.value.split('\\n').findIndex((line) => line.length > 80)");
    assert.ok(wrappedIndex > 0);
    const bounds = await measureSourceLineBounds(wrappedIndex);
    assert.ok(bounds.bottom - bounds.top > bounds.lineHeight * 1.5, JSON.stringify(bounds));
    // Step: both tops are measured from the top of the text.
    const numberTop = await executeExpression<number>(`[...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].find((element) => element.style.visibility !== 'hidden' && element.textContent === '${wrappedIndex + 1}').getBoundingClientRect().top - document.querySelector('#code .cm-content').getBoundingClientRect().top`);
    assert.ok(Math.abs(numberTop - bounds.top) <= 1, `${numberTop} vs ${bounds.top}`);
});

test("test_selected_block_line_is_marked_and_the_mark_moves", async () => {
    // Scenario: only the definition line of the selected block is marked.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    // Step: a click on a block marks its line.
    await dispatchNodeClick("B_A");
    const firstLine = await executeExpression<string>(`codeBox.value.split('\\n')[${await findNodeLineIndex("B_A")}]`);
    assert.deepEqual(await readMarkedLines(), [firstLine]);
    // Step: a click on a second block moves the mark.
    await dispatchNodeClick("B_B");
    const secondLine = await executeExpression<string>(`codeBox.value.split('\\n')[${await findNodeLineIndex("B_B")}]`);
    assert.deepEqual(await readMarkedLines(), [secondLine]);
    // Step: no selected block, no marked line.
    await selectEditorNode(null);
    assert.deepEqual(await readMarkedLines(), []);
});

test("test_typing_in_the_source_editor_redraws_the_diagram", async () => {
    await loadTwoBlocksAndFocusSourceEnd();
    await send("Input.insertText", { text: TYPED_LINE });
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_TYPED-\"]')");
});

test("test_read_only_source_editor_refuses_typing", async () => {
    await loadTwoBlocksAndFocusSourceEnd();
    await executeExpression("codeBox.readOnly = true; codeBox.focus()");
    await send("Input.insertText", { text: TYPED_LINE });
    // Step: the editor reads typed text a moment later, so wait before the check.
    await waitForTwoFrames();
    const value = await executeExpression("codeBox.value");
    await executeExpression("codeBox.readOnly = false");
    assert.equal(value, TWO_BLOCKS);
});

test("test_command_z_in_the_source_editor_undoes_typing", async () => {
    await loadTwoBlocksAndFocusSourceEnd();
    await send("Input.insertText", { text: TYPED_LINE });
    await waitForExpression("codeBox.value.includes('B_TYPED')");
    await pressKey(KeyName.Z, Modifier.Meta);
    assert.equal(await executeExpression("codeBox.value"), TWO_BLOCKS);
});

test("test_undo_after_a_block_click_removes_only_the_typed_text", async () => {
    // Scenario: a block click writes the view state into the source; undo must not damage that write.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    // Step: type a new block line after the first line.
    await executeExpression("codeBox.focus(); codeBox.setSelectionRange(codeBox.value.indexOf('\\n'), codeBox.value.indexOf('\\n'))");
    await send("Input.insertText", { text: TYPED_LINE });
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_TYPED-\"]')");
    // Step: a click on another block writes the saved view state line.
    await dispatchNodeClick("B_B");
    await waitForExpression("codeBox.value.includes('\"lastSelectedNodeId\":\"B_B\"')");
    const valueAfterClick = await executeExpression<string>("codeBox.value");
    // Step: undo removes the typed line and nothing else.
    await executeExpression("codeBox.focus()");
    await pressKey(KeyName.Z, Modifier.Meta);
    assert.equal(await executeExpression("codeBox.value"), valueAfterClick.replace(TYPED_LINE, ""));
});

test("test_view_state_save_keeps_the_editor_scroll_position", async () => {
    // Scenario: an arrow key moves the selection and saves the view state; the source stays where it is.
    await loadScrollFixture();
    await selectEditorNode("B_RAISE_ISSUE");
    await executeExpression("codeBox.scrollTop = 300");
    await waitForTwoFrames();
    await executeExpression("document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))");
    await waitForExpression("state.selectedEditorNodeId !== 'B_RAISE_ISSUE' && codeBox.value.includes(`\"lastSelectedNodeId\":\"${state.selectedEditorNodeId}\"`)");
    await waitForTwoFrames();
    assert.equal(await executeExpression("codeBox.scrollTop"), 300);
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${SCROLL_FIXTURE_NAME}`, { method: "PUT", body: scrollFixtureSource });
});
