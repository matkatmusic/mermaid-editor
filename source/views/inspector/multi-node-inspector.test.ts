import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { resetEditorFixture } from "../../../tests/editor-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../../tests/real-input.ts";

registerBrowserHooks(import.meta.url);

async function selectTwoBlocks() {
    await resetEditorFixture();
    await dispatchMouseClickOnNode("B_Start");
    await dispatchMouseClickOnNode("B_LetGo", Modifier.Meta);
}

test("test_renderMultiNodeInspector_lists_both_selected_blocks_and_shows_the_panel", async () => {
    // Steps: select two blocks, then read the panel state.
    await selectTwoBlocks();
    const panelState = await executeExpression<string>("JSON.stringify([document.getElementById('multiNodeInspector').hidden, document.getElementById('multiNodeIdList').value])");
    // Step: the panel is shown and lists the ids in selection order.
    assert.deepEqual(JSON.parse(panelState), [false, "B_Start\nB_LetGo"]);
});

test("test_renderMultiNodeInspector_copies_the_single_node_level_choices_and_align_buttons_one_time", async () => {
    // Steps: select two blocks, then count the level choices and the align button rows.
    await selectTwoBlocks();
    const copyCounts = await executeExpression<string>(`JSON.stringify([
        document.getElementById('multiNodeLevelSelect').options.length === document.getElementById('nodeLevelSelect').options.length,
        document.querySelectorAll('#multiNodeAlignRow .align-button-row').length === document.querySelectorAll('#nodeAlignRow .align-button-row').length,
    ])`);
    // Step: the counts match the single-node inspector after two renders.
    assert.deepEqual(JSON.parse(copyCounts), [true, true]);
});

test("test_renderMultiNodeInspector_hides_the_class_list_after_a_click_outside_the_picker", async () => {
    // Steps: select two blocks, open the class list, then click outside the picker.
    await selectTwoBlocks();
    await executeExpression("document.getElementById('multiClassPickerBtn').click()");
    await executeExpression("document.getElementById('multiNodeIdList').click()");
    // Step: the class list is hidden.
    assert.equal(await executeExpression("document.getElementById('multiClassPickerList').hidden"), true);
});
