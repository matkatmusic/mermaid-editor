import { test } from "node:test";
import assert from "node:assert/strict";
import { openEditorDrawer, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { KeyName, Modifier, dispatchMouseClickOnNode } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";
import {
    getFourBlocks, getOneDecision, listLinesWithout, openDiagram, openLines, dispatchDeleteKeyPress, readArrowLines, readDecisionAndChoiceIds, readDrawnArrows,
    removeChoiceByButton, removeWithDeleteKey,
} from "./nodeRemovalHelpers.ts";

async function assertConnectOfADecisionRemovesTheDecisionAndItsChoiceBlocks() {
    await openDiagram();
    await dispatchMouseClickOnNode("Q_ASK");
    await dispatchDeleteKeyPress(KeyName.Delete, Modifier.None);
    assert.deepEqual(await readDecisionAndChoiceIds(), []);
    assert.deepEqual(await readDrawnArrows(), ['B_END>B_AFTER_YES', 'B_MIDDLE>B_END', 'B_TOP>B_MIDDLE']);
}

async function assertConnectOfADecisionWhoseKeptChoiceHasNoChildLeavesNoChoiceBlock() {
    await openDiagram();
    await setEditorSource(listLinesWithout('  Q_CHOICE_ASK_YES --> B_AFTER_YES').join('\n'));
    await dispatchMouseClickOnNode("Q_ASK");
    await dispatchDeleteKeyPress(KeyName.Delete, Modifier.None);
    assert.deepEqual(await readDecisionAndChoiceIds(), []);
    assert.deepEqual(await readDrawnArrows(), ['B_MIDDLE>B_END', 'B_TOP>B_MIDDLE']);
}

async function assertConnectOfABlockOnAChainLineKeepsTheOtherArrowOfTheLine() {
    await removeWithDeleteKey([...getFourBlocks(), '  B_A --> B_B --> B_C --> B_D'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C', '  B_C --> B_D']);
}

async function assertConnectOfADecisionKeepsTheOtherArrowsOfItsChainLines() {
    await removeWithDeleteKey([...getOneDecision(), '  B_O --> B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C --> B_D'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C', '  B_C --> B_D', '  B_O --> B_A']);
}

async function assertRemoveChoiceKeepsTheOtherArrowOfItsChainLine() {
    await openLines([...getOneDecision(), '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C --> B_D']);
    await removeChoiceByButton("Q_CHOICE_ASK_YES");
    assert.deepEqual(await readArrowLines(), ['  B_C --> B_D']);
}

async function assertRemoveChoicesKeepsTheOtherArrowOfAChainLine() {
    await openLines([...getOneDecision(), '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C --> B_D']);
    await selectEditorNode("Q_ASK");
    // await executeExpression(`document.querySelector('#nodeInspectorButtonsRow button[data-action="remove-choices"]').click()`);
    // await waitForEditorAction();
    await triggerInspectorAction("remove-choices");
    assert.deepEqual(await readArrowLines(), ['  B_C --> B_D']);
}

async function assertConnectOfABlockWithAnArrowToItselfLeavesNoArrowToIt() {
    await removeWithDeleteKey([...getFourBlocks(), '  B_A --> B_B', '  B_B --> B_B'], "B_B");
    assert.deepEqual(await readArrowLines(), []);
}

async function assertConnectOfADecisionWithAnArrowToItselfKeepsThePathOfItsFirstChoice() {
    await removeWithDeleteKey([...getOneDecision(), '  B_A --> Q_ASK', '  Q_ASK --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C']);
}

function getTwoChoicesLines() {
    return [...getOneDecision(), '  Q_CHOICE_ASK_NO["No"]', '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_ASK --> Q_CHOICE_ASK_NO', '  Q_CHOICE_ASK_YES --> B_C'];
}

async function assertConnectOfADecisionWithAnExtraArrowLeavesNoArrowToARemovedNode(arrow: string) {
    await removeWithDeleteKey([...getTwoChoicesLines(), arrow], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C']);
}

async function assertConnectOfADecisionWhoseKeptChoiceLeadsBackToItLeavesNoArrowToARemovedNode() {
    await removeWithDeleteKey([...getOneDecision(), '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> Q_ASK'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), []);
}

async function assertConnectOfADecisionWhoseKeptChoiceHasTwoChildrenGivesABlockParentTheFirstChild() {
    await removeWithDeleteKey([...getOneDecision(), '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C', '  Q_CHOICE_ASK_YES --> B_D'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C']);
}

function registerDiagramAndChainLineTests() {
    test("test_connect_of_a_decision_removes_the_decision_and_its_choice_blocks", assertConnectOfADecisionRemovesTheDecisionAndItsChoiceBlocks);
    test("test_connect_of_a_decision_whose_kept_choice_has_no_child_leaves_no_choice_block", assertConnectOfADecisionWhoseKeptChoiceHasNoChildLeavesNoChoiceBlock);
    test("test_connect_of_a_block_on_a_chain_line_keeps_the_other_arrow_of_the_line", assertConnectOfABlockOnAChainLineKeepsTheOtherArrowOfTheLine);
    test("test_connect_of_a_decision_keeps_the_other_arrows_of_its_chain_lines", assertConnectOfADecisionKeepsTheOtherArrowsOfItsChainLines);
    test("test_remove_choice_keeps_the_other_arrow_of_its_chain_line", assertRemoveChoiceKeepsTheOtherArrowOfItsChainLine);
    test("test_remove_choices_keeps_the_other_arrow_of_a_chain_line", assertRemoveChoicesKeepsTheOtherArrowOfAChainLine);
}

function registerSelfArrowTests() {
    test("test_connect_of_a_block_with_an_arrow_to_itself_leaves_no_arrow_to_it", assertConnectOfABlockWithAnArrowToItselfLeavesNoArrowToIt);
    test("test_connect_of_a_decision_with_an_arrow_to_itself_keeps_the_path_of_its_first_choice", assertConnectOfADecisionWithAnArrowToItselfKeepsThePathOfItsFirstChoice);
}

function registerKeptChoiceTests() {
    for (const [caseName, arrow] of [
        ["an_arrow_into_a_dropped_choice", '  B_O --> Q_CHOICE_ASK_NO'],
        ["an_arrow_into_the_kept_choice", '  B_O --> Q_CHOICE_ASK_YES'],
        ["a_choice_that_leads_back_to_it", '  Q_CHOICE_ASK_NO --> Q_ASK'],
    ] as const) {
        test(`test_connect_of_a_decision_with_${caseName}_leaves_no_arrow_to_a_removed_node`, assertConnectOfADecisionWithAnExtraArrowLeavesNoArrowToARemovedNode.bind(null, arrow));
    }

    test("test_connect_of_a_decision_whose_kept_choice_leads_back_to_it_leaves_no_arrow_to_a_removed_node", assertConnectOfADecisionWhoseKeptChoiceLeadsBackToItLeavesNoArrowToARemovedNode);
    // A block can lead to only one node.
    test("test_connect_of_a_decision_whose_kept_choice_has_two_children_gives_a_block_parent_the_first_child", assertConnectOfADecisionWhoseKeptChoiceHasTwoChildrenGivesABlockParentTheFirstChild);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    registerDiagramAndChainLineTests();
    registerSelfArrowTests();
    registerKeptChoiceTests();
}

if (import.meta.main) {
    main();
}
