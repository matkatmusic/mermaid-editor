import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";

async function assertInsertStaticAfterSplicesAStaticNodeWithoutDroppingItsDestination() {
    const fixture = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
    await resetEditorFixture();
    await setEditorSource(fixture);
    await dispatchNodeClick('B_B');
    await triggerInspectorAction('insert-static-after');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> B_B'));
    assert.ok(source.includes('B_B --> B_NEW_1'));
    assert.ok(source.includes('B_NEW_1["New static block"]'));
    assert.ok(source.includes('B_NEW_1 --> B_C'));
    assert.ok(!source.includes('B_B --> B_C'));
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertStaticAfterSplicesAChoiceNodeWithoutDroppingItsDestination() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_PICK{"Q"}\n  Q_CHOICE_PICK_A["A"]\n  B_C["C"]\n  Q_PICK --> Q_CHOICE_PICK_A\n  Q_CHOICE_PICK_A --> B_C');
    await dispatchNodeClick('Q_CHOICE_PICK_A');
    await triggerInspectorAction('insert-static-after');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_PICK --> Q_CHOICE_PICK_A'));
    assert.ok(source.includes('Q_CHOICE_PICK_A --> B_NEW_1'));
    assert.ok(source.includes('B_NEW_1 --> B_C'));
    assert.ok(!source.includes('Q_CHOICE_PICK_A --> B_C'));
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertStaticAfterATerminalNodeMatchesTerminalAddStaticBehavior() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]');
    await dispatchNodeClick('B_A');
    await triggerInspectorAction('insert-static-after');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> B_NEW_1'));
    assert.ok(source.includes('B_NEW_1["New static block"]'));
    assert.ok(!source.includes('B_NEW_1 -->'));
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertStaticAfterAChoiceWithTwoBlocksBelowHangsBothBelowTheNewBlock() {
    // Scenario: Insert Block After on a choice with two arrows out moves both arrows out of the new block.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_PICK{"Pick"}\n  Q_CHOICE_PICK_A["A"]\n  B_C["C"]\n  B_D["D"]\n  Q_PICK --> Q_CHOICE_PICK_A\n  Q_CHOICE_PICK_A --> B_C\n  Q_CHOICE_PICK_A --> B_D');
    await dispatchNodeClick('Q_CHOICE_PICK_A');
    await triggerInspectorAction('insert-static-after');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_CHOICE_PICK_A --> B_NEW_1'));
    assert.ok(source.includes('B_NEW_1 --> B_C'));
    assert.ok(source.includes('B_NEW_1 --> B_D'));
    assert.ok(!source.includes('Q_CHOICE_PICK_A --> B_C'));
    assert.ok(!source.includes('Q_CHOICE_PICK_A --> B_D'));
    await assertEditorSourceIsSavedAndValid();
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_static_after_splices_a_static_node_without_dropping_its_destination', assertInsertStaticAfterSplicesAStaticNodeWithoutDroppingItsDestination);
    test('test_insert_static_after_splices_a_choice_node_without_dropping_its_destination', assertInsertStaticAfterSplicesAChoiceNodeWithoutDroppingItsDestination);
    test('test_insert_static_after_a_terminal_node_matches_terminal_add_static_behavior', assertInsertStaticAfterATerminalNodeMatchesTerminalAddStaticBehavior);
    test('test_insert_static_after_a_choice_with_two_blocks_below_hangs_both_below_the_new_block', assertInsertStaticAfterAChoiceWithTwoBlocksBelowHangsBothBelowTheNewBlock);
}

if (import.meta.main) {
    main();
}
