import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { selectMultiNodeLevel, dispatchClickAndWaitForEditorAction, readGraphValues, readHistoryLength, selectNodesAfterLoadingFixtureDiagram } from "../../../tests/views/inspector/multi-node-actions-helpers.ts";

async function assertWriteLevelOfSelectedNodesSetsTheLevelOfEverySelectedBlock() {
    // Scenario: choosing a level sets it on the selected blocks only.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await selectMultiNodeLevel("3");
    assert.deepEqual(await readGraphValues("node.level", ["B_ONE", "B_TWO", "B_THREE"]), [3, 3, null]);
}

async function assertWriteAlignOfSelectedNodesSetsTheJustificationOfEverySelectedBlock() {
    // Scenario: clicking a justification button writes it for both selected blocks.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await dispatchClickAndWaitForEditorAction("#multiNodeAlignRow button[data-justification='right']");
    assert.deepEqual(await executeExpression(`[...codeBox.value.matchAll(/"blockId":"(B_\\w+)".*"justification":"right"/g)].map((match) => match[1]).sort()`), ["B_ONE", "B_TWO"]);
}

async function assertWriteShapeOfSelectedNodesGivesEverySelectedDecisionOneShape() {
    // Scenario: the shape switch makes both decisions the same shape in one undo step.
    await selectNodesAfterLoadingFixtureDiagram("Q_A", "Q_B");
    const lengthBefore = await readHistoryLength();
    await dispatchClickAndWaitForEditorAction("#multiDecisionShapeSwitch");
    assert.deepEqual(await readGraphValues("node.isHexagon", ["Q_A", "Q_B"]), [false, false]);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function assertWriteClassOfSelectedNodesSetsTheClassOfEverySelectedBlock() {
    // Scenario: picking a class from the list puts both selected blocks in it.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_THREE");
    await dispatchClickAndWaitForEditorAction("#multiClassPickerBtn");
    await dispatchClickAndWaitForEditorAction("#multiClassPickerList button[data-class-name='blue']");
    assert.deepEqual(await executeExpression("['B_ONE', 'B_THREE'].map((id) => codeBox.value.split('\\n').some((line) => line.trim().startsWith('class ') && line.endsWith(' blue') && line.split(' ').at(-2).split(',').includes(id)))"), [true, true]);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_write_level_of_selected_nodes_sets_the_level_of_every_selected_block", assertWriteLevelOfSelectedNodesSetsTheLevelOfEverySelectedBlock);
    test("test_write_align_of_selected_nodes_sets_the_justification_of_every_selected_block", assertWriteAlignOfSelectedNodesSetsTheJustificationOfEverySelectedBlock);
    test("test_write_shape_of_selected_nodes_gives_every_selected_decision_one_shape", assertWriteShapeOfSelectedNodesGivesEverySelectedDecisionOneShape);
    test("test_write_class_of_selected_nodes_sets_the_class_of_every_selected_block", assertWriteClassOfSelectedNodesSetsTheClassOfEverySelectedBlock);
}

if (import.meta.main) {
    main();
}
