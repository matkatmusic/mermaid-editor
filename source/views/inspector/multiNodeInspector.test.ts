import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { resetEditorFixture } from "../../../tests/editor-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../../tests/real-input.ts";

async function selectTwoBlocks() {
    await resetEditorFixture();
    await dispatchMouseClickOnNode("B_Start");
    await dispatchMouseClickOnNode("B_LetGo", Modifier.Meta);
}

async function assertRenderMultiNodeInspectorListsBothSelectedBlocksAndShowsThePanel() {
    // Steps: select two blocks, then read the panel state.
    await selectTwoBlocks();
    const panelState = await executeExpression<string>("JSON.stringify([document.getElementById('multiNodeInspector').hidden, document.getElementById('multiNodeIdList').value])");
    // Step: the panel is shown and lists the ids in selection order.
    assert.deepEqual(JSON.parse(panelState), [false, "B_Start\nB_LetGo"]);
}

async function assertRenderMultiNodeInspectorHidesTheClassListAfterAClickOutsideThePicker() {
    // Steps: select two blocks, open the class list, then click outside the picker.
    await selectTwoBlocks();
    await executeExpression("document.getElementById('multiClassPickerBtn').click()");
    await executeExpression("document.getElementById('multiNodeIdList').click()");
    // Step: the class list is hidden.
    assert.equal(await executeExpression("document.getElementById('multiClassPickerList').hidden"), true);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_renderMultiNodeInspector_lists_both_selected_blocks_and_shows_the_panel", assertRenderMultiNodeInspectorListsBothSelectedBlocksAndShowsThePanel);
    test("test_renderMultiNodeInspector_hides_the_class_list_after_a_click_outside_the_picker", assertRenderMultiNodeInspectorHidesTheClassListAfterAClickOutsideThePicker);
}

if (import.meta.main) {
    main();
}
