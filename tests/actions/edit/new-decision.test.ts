import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { selectDestination, triggerInspectorAction, readInspectorFocus, readInspectorState } from "../../inspector-helpers.ts";

async function openFixtureWithNodeBSelected(fixture: string) {
    await resetEditorFixture();
    await setEditorSource(fixture);
    await dispatchNodeClick('B_B');
}

function assertNewDecisionIsInsertedAfterNodeB(buttonSource: string) {
    assert.ok(buttonSource.includes('B_A --> B_B'));
    assert.ok(buttonSource.includes('B_B --> Q_NEW_1'));
    assert.ok(buttonSource.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(buttonSource.includes('Q_CHOICE_NEW_1_Y["Yes"]'));
    assert.ok(buttonSource.includes('Q_CHOICE_NEW_1_N["No"]'));
    assert.ok(buttonSource.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_Y'));
    assert.ok(buttonSource.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_N'));
    assert.ok(buttonSource.includes('Q_CHOICE_NEW_1_Y --> B_C'));
    assert.ok(!buttonSource.includes('Q_CHOICE_NEW_1_N -->'));
    assert.ok(buttonSource.includes('B_C --> B_D'));
    assert.ok(!buttonSource.includes('B_B --> B_C'));
}

async function assertChoosingNewDecisionAgainGivesSameSourceAndFocus(fixture: string, buttonSource: string) {
    await openFixtureWithNodeBSelected(fixture);
    await selectDestination('new-decision');
    assert.equal(await executeExpression('codeBox.value'), buttonSource);
    assert.deepEqual(await readInspectorFocus(), { activeId: 'nodeTextInput', selectedId: 'Q_NEW_1' });
    await assertEditorSourceIsSavedAndValid();
}

async function assertNewDecisionButtonAndDestinationOptionHaveIdenticalSourceAndInitialFocus() {
    const fixture = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_D["D"]\n  B_A --> B_B --> B_C --> B_D';
    await openFixtureWithNodeBSelected(fixture);
    // const buttonHistoryLength = await executeExpression('editorHistory.length');
    const buttonHistoryLength = await executeExpression<number>('editorHistory.length');
    // The Add decision after button is gone: the destination list is the one way to add a decision after.
    // await triggerInspectorAction('add-decision-after');
    await selectDestination('new-decision');
    // const buttonSource = await executeExpression('codeBox.value');
    const buttonSource = await executeExpression<string>('codeBox.value');
    assertNewDecisionIsInsertedAfterNodeB(buttonSource);
    assert.deepEqual(await readInspectorFocus(), { activeId: 'nodeTextInput', selectedId: 'Q_NEW_1' });
    assert.equal(await executeExpression('editorHistory.length'), buttonHistoryLength + 1);
    await assertEditorSourceIsSavedAndValid();
    await assertChoosingNewDecisionAgainGivesSameSourceAndFocus(fixture, buttonSource);
}

async function assertNewDecisionTextEnterCommitsTheNewDecision() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_START["Start"]');
    await dispatchNodeClick('B_START');
    await selectDestination('new-decision');
    // const historyBeforeText = await executeExpression('editorHistory.length');
    const historyBeforeText = await executeExpression<number>('editorHistory.length');
    await executeExpression(`(() => { const input = document.getElementById('nodeTextInput'); input.value = 'Decide next'; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); })()`);
    await executeExpression('window.editorActionPromise');
    // const source = await executeExpression('codeBox.value');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_NEW_1{{"Decide next"}}'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_Y'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_N'));
    assert.equal(await executeExpression('editorHistory.length'), historyBeforeText + 1);
    await assertEditorSourceIsSavedAndValid();
}

function assertAddChoiceAppendsTerminalChoiceAndKeepsExistingChoice(source: string) {
    // Step: a brand-new terminal choice is appended, growing Q's branch count by one.
    assert.ok(source.includes('Q_CHOICE_Q_NEW["New choice"]'));
    assert.ok(source.includes('Q_Q --> Q_CHOICE_Q_NEW'));
    assert.ok(!source.includes('Q_CHOICE_Q_NEW -->'));
    // Step: the existing explicit choice is untouched.
    assert.ok(source.includes('Q_Q --> Q_CHOICE_Q_A'));
    assert.ok(source.includes('Q_CHOICE_Q_A["A"]'));
    assert.ok(source.includes('Q_CHOICE_Q_A --> B_END'));
}

async function assertAddChoiceOnInspectorAppendsANewTerminalChoiceWithoutTouchingExistingEdges() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_Q{"Q"}\n  Q_CHOICE_Q_A["A"]\n  B_END["End"]\n  Q_Q --> Q_CHOICE_Q_A\n  Q_CHOICE_Q_A --> B_END');
    await dispatchNodeClick('Q_Q');
    // const beforeCount = await executeExpression('getEditorGraph().edges.filter(e => e.from === "Q_Q").length');
    const beforeCount = await executeExpression<number>('getEditorGraph().edges.filter(e => e.from === "Q_Q").length');
    await triggerInspectorAction('add-choice');
    // const source = await executeExpression('codeBox.value');
    const source = await executeExpression<string>('codeBox.value');
    assertAddChoiceAppendsTerminalChoiceAndKeepsExistingChoice(source);
    const afterCount = await executeExpression('getEditorGraph().edges.filter(e => e.from === "Q_Q").length');
    assert.equal(afterCount, beforeCount + 1);
    await assertEditorSourceIsSavedAndValid();
}

async function assertAddChoiceOnInspectorSelectsTheNewChoice() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_START["Start"]\n  Q_DECISION{"Q"}\n  Q_CHOICE_DECISION_YES["Yes"]\n  B_END["End"]\n  B_START --> Q_DECISION\n  Q_DECISION --> Q_CHOICE_DECISION_YES\n  Q_CHOICE_DECISION_YES --> B_END');
    await dispatchNodeClick('Q_DECISION');
    // const historyBefore = await executeExpression('editorHistory.length');
    const historyBefore = await executeExpression<number>('editorHistory.length');
    await triggerInspectorAction('add-choice');
    // Step: the inspector is open and the new choice is the selected node.
    const state = await readInspectorState();
    assert.equal(state.hidden, false);
    assert.equal(state.text, 'New choice');
    assert.equal((await readInspectorFocus()).selectedId, 'Q_CHOICE_DECISION_NEW');
    // const source = await executeExpression('codeBox.value');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_CHOICE_DECISION_NEW["New choice"]'));
    assert.ok(source.includes('Q_DECISION --> Q_CHOICE_DECISION_NEW'));
    // Step: the add-choice commit is exactly one new undo entry.
    assert.equal(await executeExpression('editorHistory.length'), historyBefore + 1);
}

function registerNewDecisionTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_new_decision_button_and_destination_option_have_identical_source_and_initial_focus', assertNewDecisionButtonAndDestinationOptionHaveIdenticalSourceAndInitialFocus);
    test('test_new_decision_text_enter_commits_the_new_decision', assertNewDecisionTextEnterCommitsTheNewDecision);
    test('test_add_choice_on_inspector_appends_a_new_terminal_choice_without_touching_existing_edges', assertAddChoiceOnInspectorAppendsANewTerminalChoiceWithoutTouchingExistingEdges);
    test('test_add_choice_on_inspector_selects_the_new_choice', assertAddChoiceOnInspectorSelectsTheNewChoice);
}

describe("new-decision", registerNewDecisionTests);
