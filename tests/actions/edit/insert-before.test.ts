import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { editorFixtureSource } from "../../fixtures.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, executeEditorAction, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { triggerInspectorAction, readInspectorState } from "../../inspector-helpers.ts";
import { splitEditorMetadata } from "../../../source/model/editor-metadata.ts";

function assertIncomingEdgesRedirectedTo(source: string, newNodeId: string, targetId: string) {
    const incomingChoiceIds = ['Q_CHOICE_Q1_NEW2', 'Q_CHOICE_Q2_NEW2', 'Q_CHOICE_Q3_NEW2', 'Q_CHOICE_Q4_NEW2'];
    for (const incomingChoiceId of incomingChoiceIds) {
        assert.ok(source.includes(`${incomingChoiceId} --> ${newNodeId}`));
        assert.ok(!source.includes(`${incomingChoiceId} --> ${targetId}`));
    }
}

function assertNewDecisionHasOneLeadingChoiceInto(source: string, targetId: string) {
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_NEW["New choice"]'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_NEW'));
    const decisionOutgoingCount = source.split('Q_NEW_1 -->').length - 1;
    assert.equal(decisionOutgoingCount, 1);
    assert.ok(source.includes(`Q_CHOICE_NEW_1_NEW --> ${targetId}`));
}

function assertNewDecisionHasYesAndNoChoices(source: string) {
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y["Yes"]'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_N["No"]'));
    const decisionOutgoingCount = source.split('Q_NEW_1 -->').length - 1;
    assert.equal(decisionOutgoingCount, 2);
}

async function assertUndoRestoresFixtureSource() {
    await executeExpression('window.applyEditorUndo(); window.editorActionPromise');
    // Task 157: an open now moves the view, so the saved view state differs from the fixture.
    // assert.equal(await executeExpression('codeBox.value'), editorFixtureSource);
    const undoneSource = await executeExpression<string>('codeBox.value');
    assert.equal(splitEditorMetadata(undoneSource).source, splitEditorMetadata(editorFixtureSource).source);
}

async function assertInsertStaticBeforeSplicesIncomingEdgesWithTheirLabels() {
    await resetEditorFixture();
    // Step: select the fan-in target "Let it go" and insert a static block before it.
    await dispatchNodeClick('B_LetGo');
    const historyBefore = await executeExpression<number>('editorHistory.length');
    await triggerInspectorAction('insert-static-before');
    const source = await executeExpression<string>('codeBox.value');
    // Step: the new static block is declared and sits directly before "Let it go".
    assert.ok(source.includes('B_NEW_1["New static block"]'));
    assert.ok(source.includes('B_NEW_1 --> B_LetGo'));
    assert.ok(source.includes('B_LetGo["Let it go"]'));
    // Step: every former incoming edge is redirected to the new block.
    assertIncomingEdgesRedirectedTo(source, 'B_NEW_1', 'B_LetGo');
    // Step: "Let it go" still exists (a new predecessor was spliced in front of it), so it stays selected.
    // assert.equal((await readInspectorState()).hidden, true);
    assert.equal((await readInspectorState()).hidden, false);
    // Step: it is a single history entry.
    assert.equal(await executeExpression('editorHistory.length'), historyBefore + 1);
    // Step: undo restores the original diagram text exactly.
    await assertUndoRestoresFixtureSource();
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertStaticBeforeRootNodeBecomesNewRoot() {
    await resetEditorFixture();
    // Step: select "Start", which has no predecessor, and insert a static block before it.
    await dispatchNodeClick('B_Start');
    const historyBefore = await executeExpression<number>('editorHistory.length');
    await triggerInspectorAction('insert-static-before');
    const source = await executeExpression<string>('codeBox.value');
    // Step: the new block leads into Start; Start keeps its own declaration untouched.
    assert.ok(source.includes('B_NEW_1["New static block"]'));
    assert.ok(source.includes('B_NEW_1 --> B_Start'));
    assert.ok(source.includes('B_Start["Something happened.<br/>Say something, or let it go?"]'));
    // Step: "Start" still exists (a new predecessor became the root instead), so it stays selected.
    // assert.equal((await readInspectorState()).hidden, true);
    assert.equal((await readInspectorState()).hidden, false);
    assert.equal(await executeExpression('editorHistory.length'), historyBefore + 1);
    await assertUndoRestoresFixtureSource();
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertDecisionBeforeAddsOneLeadingChoiceAndSplicesIncomingEdges() {
    await resetEditorFixture();
    // Step: select the fan-in target "Let it go" and insert a Decision & leading choice before it.
    await dispatchNodeClick('B_LetGo');
    const historyBefore = await executeExpression<number>('editorHistory.length');
    await triggerInspectorAction('insert-decision-before');
    const source = await executeExpression<string>('codeBox.value');
    // Step: the new Decision has exactly one outgoing edge, to its new choice, which leads to "Let it go", unlabelled.
    assertNewDecisionHasOneLeadingChoiceInto(source, 'B_LetGo');
    assert.ok(source.includes('B_LetGo["Let it go"]'));
    // Step: every former incoming edge is redirected to the new Decision.
    assertIncomingEdgesRedirectedTo(source, 'Q_NEW_1', 'B_LetGo');
    // Step: "Let it go" still exists (a new Decision was spliced in front of it), so it stays selected.
    // assert.equal((await readInspectorState()).hidden, true);
    assert.equal((await readInspectorState()).hidden, false);
    assert.equal(await executeExpression('editorHistory.length'), historyBefore + 1);
    // Step: undo restores the original source exactly.
    await assertUndoRestoresDiagramTextBeforeTrailer();
    await assertEditorSourceIsSavedAndValid();
}

async function assertUndoRestoresDiagramTextBeforeTrailer() {
    await executeExpression('window.applyEditorUndo(); window.editorActionPromise');
    // The trailer stores the scroll position, which centering the new Decision changed; compare the diagram text only.
    const undoneSource = await executeExpression<string>('codeBox.value');
    assert.equal(undoneSource.split('\n%%%%====')[0], editorFixtureSource.split('\n%%%%====')[0]);
}

async function assertInsertDecisionWithTwoChoicesBeforeAddsYesAndNoAndSplicesIncomingEdges() {
    await resetEditorFixture();
    // Step: select the fan-in target "Let it go" and insert a Decision with two choices before it.
    await dispatchNodeClick('B_LetGo');
    const historyBefore = await executeExpression<number>('editorHistory.length');
    await executeEditorAction('insertDecisionWithTwoChoicesBefore');
    const source = await executeExpression<string>('codeBox.value');
    // Step: the new Decision has the choices Yes and No.
    assertNewDecisionHasYesAndNoChoices(source);
    // Step: Yes leads to "Let it go", and No leads nowhere.
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y --> B_LetGo'));
    assert.ok(!source.includes('Q_CHOICE_NEW_1_N -->'));
    // Step: every former incoming edge is redirected to the new Decision.
    assertIncomingEdgesRedirectedTo(source, 'Q_NEW_1', 'B_LetGo');
    assert.equal(await executeExpression('editorHistory.length'), historyBefore + 1);
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertDecisionBeforeRootNodeBecomesNewRoot() {
    await resetEditorFixture();
    // Step: select "Start", which has no predecessor, and insert a Decision & leading choice before it.
    await dispatchNodeClick('B_Start');
    await triggerInspectorAction('insert-decision-before');
    const source = await executeExpression<string>('codeBox.value');
    assertNewDecisionHasOneLeadingChoiceInto(source, 'B_Start');
    // Step: "Start" still exists (a new Decision became the root instead), so it stays selected.
    // assert.equal((await readInspectorState()).hidden, true);
    assert.equal((await readInspectorState()).hidden, false);
    await assertEditorSourceIsSavedAndValid();
}

function registerInsertBeforeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_static_block_before_splices_incoming_edges_with_their_labels', assertInsertStaticBeforeSplicesIncomingEdgesWithTheirLabels);
    test('test_insert_static_block_before_a_root_node_becomes_the_new_root', assertInsertStaticBeforeRootNodeBecomesNewRoot);
    test('test_insert_decision_before_adds_one_leading_choice_and_splices_incoming_edges', assertInsertDecisionBeforeAddsOneLeadingChoiceAndSplicesIncomingEdges);
    test('test_insert_decision_with_two_choices_before_adds_yes_and_no_and_splices_incoming_edges', assertInsertDecisionWithTwoChoicesBeforeAddsYesAndNoAndSplicesIncomingEdges);
    test('test_insert_decision_before_a_root_node_becomes_the_new_root', assertInsertDecisionBeforeRootNodeBecomesNewRoot);
}

describe("insert before", registerInsertBeforeTests);
