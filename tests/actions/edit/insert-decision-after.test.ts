import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";

function assertSourceHoldsNewDecisionAfterBlock(source: string) {
    assert.ok(source.includes('B_A --> B_B'));
    assert.ok(source.includes('B_B --> Q_NEW_1'));
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y["Yes"]'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_N["No"]'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_Y'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_N'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y --> B_C'));
    assert.ok(!source.includes('Q_CHOICE_NEW_1_N -->'));
    assert.ok(!source.includes('B_B --> B_C'));
}

async function assertInsertDecisionAfterABlockSplicesDecision() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C');
    await dispatchNodeClick('B_B');
    await triggerInspectorAction('insert-decision-after');
    const source = await executeExpression<string>('codeBox.value');
    assertSourceHoldsNewDecisionAfterBlock(source);
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertDecisionAfterAChoiceSplicesDecision() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_PICK{"Q"}\n  Q_CHOICE_PICK_A["A"]\n  B_C["C"]\n  Q_PICK --> Q_CHOICE_PICK_A\n  Q_CHOICE_PICK_A --> B_C');
    await dispatchNodeClick('Q_CHOICE_PICK_A');
    await triggerInspectorAction('insert-decision-after');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_PICK --> Q_CHOICE_PICK_A'));
    assert.ok(source.includes('Q_CHOICE_PICK_A --> Q_NEW_1'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y --> B_C'));
    assert.ok(!source.includes('Q_CHOICE_NEW_1_N -->'));
    assert.ok(!source.includes('Q_CHOICE_PICK_A --> B_C'));
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertDecisionAfterSplicesBlocksAndChoicesWithOneTerminalBranch() {
    await assertInsertDecisionAfterABlockSplicesDecision();
    await assertInsertDecisionAfterAChoiceSplicesDecision();
}

async function assertInsertDecisionAfterATerminalNodeCreatesTwoTerminalChoices() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]');
    await dispatchNodeClick('B_A');
    await triggerInspectorAction('insert-decision-after');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> Q_NEW_1'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_Y'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_N'));
    assert.ok(!source.includes('Q_CHOICE_NEW_1_Y -->'));
    assert.ok(!source.includes('Q_CHOICE_NEW_1_N -->'));
    await assertEditorSourceIsSavedAndValid();
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_decision_after_splices_blocks_and_choices_with_one_terminal_branch', assertInsertDecisionAfterSplicesBlocksAndChoicesWithOneTerminalBranch);
    test('test_insert_decision_after_a_terminal_node_creates_two_terminal_choices', assertInsertDecisionAfterATerminalNodeCreatesTwoTerminalChoices);
}

if (import.meta.main) {
    main();
}
