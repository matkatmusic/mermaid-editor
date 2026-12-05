import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { dispatchClickAndWaitForEditorAction, isShown, readGraphValues, readHistoryLength, readPressedAlignButtons, readText, selectNodesAfterLoadingFixtureDiagram } from "./multi-node-actions-helpers.ts";

async function assertJustificationGoesToEverySelectedBlock() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await dispatchClickAndWaitForEditorAction("#multiNodeAlignRow button[data-justification='right']");
    assert.deepEqual(await executeExpression(`[...codeBox.value.matchAll(/"blockId":"(B_\\w+)".*"justification":"right"/g)].map((match) => match[1]).sort()`), ["B_ONE", "B_TWO"]);
    assert.deepEqual(await readPressedAlignButtons(), ["right", "center"]);
}

async function assertAlignmentGoesToEverySelectedBlock() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await dispatchClickAndWaitForEditorAction("#multiNodeAlignRow button[data-alignment='top']");
    assert.deepEqual(await executeExpression(`[...codeBox.value.matchAll(/"blockId":"(B_\\w+)".*"alignment":"top"/g)].map((match) => match[1]).sort()`), ["B_ONE", "B_TWO"]);
}

async function assertClassGoesToEverySelectedBlockInOneUndoStep() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_THREE", "B_FOUR");
    const lengthBefore = await readHistoryLength();
    await dispatchClickAndWaitForEditorAction("#multiClassPickerBtn");
    await dispatchClickAndWaitForEditorAction("#multiClassPickerList button[data-class-name='blue']");
    assert.deepEqual(await executeExpression("['B_ONE', 'B_THREE', 'B_FOUR'].map((id) => codeBox.value.split('\\n').some((line) => line.trim().startsWith('class ') && line.endsWith(' blue') && line.split(' ').at(-2).split(',').includes(id)))"), [true, true, true]);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
    assert.equal(await readText("multiClassPickerLabel"), "blue");
}

async function assertClassPickerShowsTheCommonClass() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    assert.equal(await readText("multiClassPickerLabel"), "red");
}

async function assertClassPickerIsEmptyForBlocksWithDifferentClasses() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_THREE");
    assert.equal(await readText("multiClassPickerLabel"), "");
}

async function assertClassPickerIsHiddenForBlocksOfDifferentTypes() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "Q_A");
    assert.equal(await isShown("multiNodeClassRow"), false);
}

async function assertShapeSwitchShowsOnlyWhenEverySelectedBlockIsADecision() {
    await selectNodesAfterLoadingFixtureDiagram("Q_A", "Q_B");
    assert.equal(await isShown("multiDecisionShapeRow"), true);
    await dispatchMouseClickOnNode("B_ONE", Modifier.Meta);
    assert.equal(await isShown("multiDecisionShapeRow"), false);
}

async function assertShapeSwitchIsMixedForDifferentShapes() {
    await selectNodesAfterLoadingFixtureDiagram("Q_A", "Q_B");
    assert.equal(await executeExpression("document.getElementById('multiDecisionShapeSwitch').indeterminate"), true);
}

async function assertShapeSwitchGivesEverySelectedDecisionOneShapeInOneUndoStep() {
    await selectNodesAfterLoadingFixtureDiagram("Q_A", "Q_B");
    const lengthBefore = await readHistoryLength();
    await dispatchClickAndWaitForEditorAction("#multiDecisionShapeSwitch");
    assert.deepEqual(await readGraphValues("node.isHexagon", ["Q_A", "Q_B"]), [false, false]);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_justification_goes_to_every_selected_block", assertJustificationGoesToEverySelectedBlock);
    test("test_an_alignment_goes_to_every_selected_block", assertAlignmentGoesToEverySelectedBlock);
    test("test_a_class_goes_to_every_selected_block_in_one_undo_step", assertClassGoesToEverySelectedBlockInOneUndoStep);
    test("test_the_class_picker_shows_the_common_class", assertClassPickerShowsTheCommonClass);
    test("test_the_class_picker_is_empty_for_blocks_with_different_classes", assertClassPickerIsEmptyForBlocksWithDifferentClasses);
    test("test_the_class_picker_is_hidden_for_blocks_of_different_types", assertClassPickerIsHiddenForBlocksOfDifferentTypes);
    test("test_the_shape_switch_shows_only_when_every_selected_block_is_a_decision", assertShapeSwitchShowsOnlyWhenEverySelectedBlockIsADecision);
    test("test_the_shape_switch_is_mixed_for_different_shapes", assertShapeSwitchIsMixedForDifferentShapes);
    test("test_the_shape_switch_gives_every_selected_decision_one_shape_in_one_undo_step", assertShapeSwitchGivesEverySelectedDecisionOneShapeInOneUndoStep);
}

if (import.meta.main) {
    main();
}
