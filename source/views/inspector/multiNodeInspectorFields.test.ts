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

async function test_renderMultiNodeInspector_copies_the_single_node_level_choices_and_align_buttons_one_time() {
    // Steps: select two blocks, then count the level choices and the align button rows.
    await selectTwoBlocks();
    const copyCounts = await executeExpression<string>(`JSON.stringify([
        document.getElementById('multiNodeLevelSelect').options.length === document.getElementById('nodeLevelSelect').options.length,
        document.querySelectorAll('#multiNodeAlignRow .align-button-row').length === document.querySelectorAll('#nodeAlignRow .align-button-row').length,
    ])`);
    // Step: the counts match the single-node inspector after two renders.
    assert.deepEqual(JSON.parse(copyCounts), [true, true]);
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_renderMultiNodeInspector_copies_the_single_node_level_choices_and_align_buttons_one_time", test_renderMultiNodeInspector_copies_the_single_node_level_choices_and_align_buttons_one_time);
}

if (import.meta.main) {
    main();
}
