import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, stopTypingBurst } from "../../editor-helpers.ts";
import { dispatchClickOnNodeAndWaitForRender, openDiagramAndCountDraws, readDrawCount, readFill } from "./kept-drawing-helpers.ts";

async function assertClickOnTwoBlocksDrawsNothingNew() {
    await openDiagramAndCountDraws();
    await dispatchClickOnNodeAndWaitForRender("B_ONE");
    await dispatchClickOnNodeAndWaitForRender("B_TWO");
    assert.equal(await readDrawCount(), 0);
}

async function assertClickWithoutNewDrawMovesSelectedLookInspectorPhoneViewAndSourceSelection() {
    await openDiagramAndCountDraws();
    await dispatchClickOnNodeAndWaitForRender("B_ONE");
    await dispatchClickOnNodeAndWaitForRender("B_TWO");
    // Step: only the clicked block has the selected look.
    assert.deepEqual(await executeExpression(`[...document.querySelectorAll('#diagram .editor-selected')].map((el) => el.id.replace(/^.*flowchart-/, '').replace(/-\\d+$/, ''))`), ["B_TWO"]);
    // Step: the node inspector shows the text of the clicked block.
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "Two");
    // Step: the phone view shows the clicked block.
    assert.equal(await executeExpression(`!!document.querySelector('#phoneDiagram [data-node-id="B_TWO"]')`), true);
    // Step: the source selection is the line of the clicked block.
    assert.equal(await executeExpression("codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd).trim()"), 'B_TWO["Two"]');
}

async function assertClicksKeepOneNotesDotAndSameLevelColor() {
    await openDiagramAndCountDraws();
    const fillBeforeClicks = await readFill("B_ONE");
    await dispatchClickOnNodeAndWaitForRender("B_ONE");
    await dispatchClickOnNodeAndWaitForRender("B_TWO");
    await dispatchClickOnNodeAndWaitForRender("B_ONE");
    assert.equal(await executeExpression("document.querySelectorAll('#diagram .note-dot').length"), 1);
    assert.equal(await readFill("B_ONE"), fillBeforeClicks);
}

function registerKeptDrawingTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test.afterEach(stopTypingBurst);
    test("test_a_click_on_two_blocks_draws_nothing_new", assertClickOnTwoBlocksDrawsNothingNew);
    test("test_a_click_without_a_new_draw_moves_the_selected_look_the_inspector_the_phone_view_and_the_source_selection", assertClickWithoutNewDrawMovesSelectedLookInspectorPhoneViewAndSourceSelection);
    test("test_clicks_keep_one_notes_dot_and_the_same_level_color", assertClicksKeepOneNotesDotAndSameLevelColor);
}

describe("kept drawing", registerKeptDrawingTests);
