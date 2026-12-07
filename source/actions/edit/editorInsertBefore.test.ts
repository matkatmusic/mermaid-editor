import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchClickOnActionMenuItemByText, triggerRightClickOnNodeWithMouse } from "../../../tests/action-menu-helpers.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { readInspectorFocus } from "../../../tests/inspectorHelpers.ts";

function getTwoBlocksSource(): string {
    return 'flowchart TD\n  B_FIRST["Start"]\n  B_SECOND["Middle"]\n  B_THIRD["End"]\n  B_FIRST --> B_SECOND\n  B_SECOND --> B_THIRD';
}

async function assertInsertStaticBeforePutsNewBlockBetweenBlockAndItsSource() {
    // Scenario: the insert-static-before button puts a new block in front of the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // right click the middle block, then click Insert Block Before.
    await triggerRightClickOnNodeWithMouse('B_SECOND');
    await dispatchClickOnActionMenuItemByText('Insert Block Before');
    // the source links the first block to the new block, and the new block to the second block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_FIRST --> B_NEW_1'));
    assert.ok(source.includes('B_NEW_1 --> B_SECOND'));
}

async function assertInsertDecisionBeforePutsNewDecisionInFrontOfSelectedBlock() {
    // Scenario: the insert-decision-before button puts a new decision in front of the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // right click the middle block, then click Insert Decision & Leading Choice Before.
    await triggerRightClickOnNodeWithMouse('B_SECOND');
    await dispatchClickOnActionMenuItemByText('Insert Decision & Leading Choice Before');
    // the source has the new decision and the first block links to it.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('B_FIRST --> Q_NEW_1'));
}

async function assertAddLeadingStaticBlockAddsNewBlockWithArrowToSelectedBlockAndSelectsIt() {
    // Scenario: the add-leading-block menu item adds a new block that points at the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // right click the second block, then click Add Leading Block.
    await triggerRightClickOnNodeWithMouse('B_SECOND');
    await dispatchClickOnActionMenuItemByText('Add Leading Block');
    // the source has the new block and an arrow from it to the second block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_NEW_1["New static block"]'));
    assert.ok(source.includes('B_NEW_1 --> B_SECOND'));
    // the new block is the selected node.
    assert.equal((await readInspectorFocus()).selectedId, 'B_NEW_1');
}

async function assertInsertDecisionWithTwoChoicesBeforeAddsNewDecisionInFrontOfSelectedBlock() {
    // Scenario: the insert-decision-before menu item adds a new decision in front of the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // right click the second block, then click Insert Decision Before.
    await triggerRightClickOnNodeWithMouse('B_SECOND');
    await dispatchClickOnActionMenuItemByText('Insert Decision Before');
    // the source has the new decision and the first block links to it.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('B_FIRST --> Q_NEW_1'));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_static_before_puts_a_new_block_between_a_block_and_its_source', assertInsertStaticBeforePutsNewBlockBetweenBlockAndItsSource);
    test('test_insert_decision_before_puts_a_new_decision_in_front_of_the_selected_block', assertInsertDecisionBeforePutsNewDecisionInFrontOfSelectedBlock);
    test('test_add_leading_static_block_adds_a_new_block_with_an_arrow_to_the_selected_block_and_selects_it', assertAddLeadingStaticBlockAddsNewBlockWithArrowToSelectedBlockAndSelectsIt);
    test('test_insert_decision_with_two_choices_before_adds_a_new_decision_in_front_of_the_selected_block', assertInsertDecisionWithTwoChoicesBeforeAddsNewDecisionInFrontOfSelectedBlock);
}

if (import.meta.main) {
    main();
}
