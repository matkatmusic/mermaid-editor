import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture, executeEditorAction, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { selectDestination, readDestinationRender, readDestinationState } from "../../inspector-helpers.ts";

async function assertDestinationListsTerminalThenUniqueStaticAndDecisionNodesInSourceOrder() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_START["Start"]\n  Q_DECISION{"Decide"}\n  Q_CHOICE_DECISION_Y["Yes"]\n  B_LATER["Later"]\n  B_START --> Q_DECISION\n  Q_DECISION --> Q_CHOICE_DECISION_Y\n  Q_CHOICE_DECISION_Y --> B_LATER\n  B_LATER --> Q_DECISION');
    await dispatchNodeClick('Q_CHOICE_DECISION_Y');
    assert.deepEqual((await readDestinationState()).options, [
        { value: '', text: 'Terminal' },
        { value: 'new-static', text: 'New static block' },
        { value: 'new-decision', text: 'New Decision block' },
        { value: 'B_START', text: 'Start (B_START)' },
        { value: 'Q_DECISION', text: 'Decide (Q_DECISION)' },
        { value: 'B_LATER', text: 'Later (B_LATER)' },
    ]);
}

async function assertDestinationIsHiddenForDecisionsAndCloseTracksTerminalStaticOrChoice() {
    await resetEditorFixture();
    await dispatchNodeClick('Q_Q1');
    assert.equal((await readDestinationState()).hidden, true);
    await dispatchNodeClick('B_LetGo');
    assert.equal((await readDestinationState()).dismiss, 'Close');
    await dispatchNodeClick('Q_CHOICE_Q1_NEW2');
    assert.equal((await readDestinationState()).dismiss, 'Cancel');
}

async function assertDestinationRowIsPaintedLabelledAndPopulated() {
    const render = await readDestinationRender();
    assert.notEqual(render.display, 'none');
    assert.equal(render.labelText, 'Destination:');
    assert.ok(render.optionCount > 0);
}

async function assertDestinationRowIsRenderedForChoiceAndStaticNodesButNotForDecisionNodes() {
    await resetEditorFixture();
    // Selecting a choice node with an explicit destination paints and labels the row with a populated menu.
    await dispatchNodeClick('Q_CHOICE_Q1_NEW2');
    await assertDestinationRowIsPaintedLabelledAndPopulated();
    // Step: select the LetGo static block; the destination row is painted, labelled, and its menu is populated.
    await dispatchNodeClick('B_LetGo');
    await assertDestinationRowIsPaintedLabelledAndPopulated();
    // Step: select the Q1 decision node; the destination row is not painted and its menu is empty.
    await dispatchNodeClick('Q_Q1');
    const render = await readDestinationRender();
    assert.equal(render.display, 'none');
    assert.equal(render.optionCount, 0);
}

async function assertDestinationReplacesAnOutgoingEdgeAndKeepsTheOldPathAsAnOrphan() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  Q_D{"D"}\n  B_A --> B_B\n  B_B --> B_C\n  B_C --> Q_D');
    await dispatchNodeClick('B_A');
    await selectDestination('B_C');
    // const source = await executeExpression('codeBox.value');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> B_C'));
    assert.ok(!source.includes('B_A --> B_B'));
    assert.ok(source.includes('B_B["B"]'));
    assert.ok(source.includes('B_B --> B_C'));
    await assertEditorSourceIsSavedAndValid();
}

async function assertDestinationTerminalRemovesOnlyTheSelectedOutgoingEdge() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C');
    await dispatchNodeClick('B_A');
    await selectDestination('');
    // const source = await executeExpression('codeBox.value');
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(!source.includes('B_A --> B_B'));
    assert.ok(source.includes('B_A["A"]'));
    assert.ok(source.includes('B_B["B"]'));
    assert.ok(source.includes('B_B --> B_C'));
    await dispatchNodeClick('B_A');
    assert.equal((await readDestinationState()).dismiss, 'Close');
    await assertEditorSourceIsSavedAndValid();
}

async function assertDestinationAcceptsDescendantsAndCurrentValueIsANoOp() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C');
    await dispatchNodeClick('B_A');
    const current = await executeExpression('codeBox.value');
    await selectDestination('B_B');
    assert.equal(await executeExpression('codeBox.value'), current);
    await selectDestination('B_C');
    await dispatchNodeClick('B_C');
    await selectDestination('B_A');
    // assert.ok((await executeExpression('codeBox.value')).includes('B_C --> B_A'));
    assert.ok((await executeExpression<string>('codeBox.value')).includes('B_C --> B_A'));
    await assertEditorSourceIsSavedAndValid();
}

async function assertInsertStaticBeforeSplicesAChainedEdgeLine() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B --> B_C');
    // Step: select the middle node of a one-line A --> B --> C chain.
    await selectEditorNode('B_B');
    await executeEditorAction('insertStaticBefore');
    // const updated = await executeExpression('codeBox.value');
    const updated = await executeExpression<string>('codeBox.value');
    // Step: only A --> B is replaced; B --> C is retained and the new node is connected.
    assert.ok(updated.includes('B_A --> B_NEW_1'));
    assert.ok(updated.includes('B_NEW_1 --> B_B'));
    assert.ok(updated.includes('B_B --> B_C'));
    assert.ok(!updated.includes('B_A --> B_B --> B_C'));
    // Step: the rendered graph contains the complete connected path, not an orphaned new node.
    for (const id of ['B_A', 'B_NEW_1', 'B_B', 'B_C'])
        assert.equal(await executeExpression(`!!document.querySelector('[id*="flowchart-${id}-"]')`), true);
    await assertEditorSourceIsSavedAndValid();
}

async function renameNodeAThenChooseDestinationAndGetSource() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  Q_C{"C"}\n  B_A --> B_B\n  B_B --> Q_C');
    await dispatchNodeClick('B_A');
    await executeExpression("document.getElementById('nodeTextInput').value = 'Renamed A'");
    await selectDestination('Q_C');
    // let source = await executeExpression('codeBox.value');
    return executeExpression<string>('codeBox.value');
}

async function applyEditorUndoAndGetSource() {
    await executeExpression('window.applyEditorUndo(); window.editorActionPromise');
    // source = await executeExpression('codeBox.value');
    return executeExpression<string>('codeBox.value');
}

async function assertDirtyTextThenDestinationCreatesTwoOrderedUndoEntries() {
    let source = await renameNodeAThenChooseDestinationAndGetSource();
    assert.ok(source.includes('B_A["Renamed A"]'));
    assert.ok(source.includes('B_A --> Q_C'));
    source = await applyEditorUndoAndGetSource();
    assert.ok(source.includes('B_A["Renamed A"]'));
    assert.ok(source.includes('B_A --> B_B'));
    source = await applyEditorUndoAndGetSource();
    assert.ok(source.includes('B_A["A"]'));
    assert.ok(source.includes('B_A --> B_B'));
    await assertEditorSourceIsSavedAndValid();
}

function registerDestinationTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_lists_terminal_then_unique_static_and_decision_nodes_in_source_order", assertDestinationListsTerminalThenUniqueStaticAndDecisionNodesInSourceOrder);
    test("test_destination_is_hidden_for_decisions_and_close_tracks_terminal_static_or_choice", assertDestinationIsHiddenForDecisionsAndCloseTracksTerminalStaticOrChoice);
    test("test_destination_row_is_rendered_for_choice_and_static_nodes_but_not_for_decision_nodes", assertDestinationRowIsRenderedForChoiceAndStaticNodesButNotForDecisionNodes);
    test("test_destination_replaces_an_outgoing_edge_and_keeps_the_old_path_as_an_orphan", assertDestinationReplacesAnOutgoingEdgeAndKeepsTheOldPathAsAnOrphan);
    test("test_destination_terminal_removes_only_the_selected_outgoing_edge", assertDestinationTerminalRemovesOnlyTheSelectedOutgoingEdge);
    test("test_destination_accepts_descendants_and_current_value_is_a_no_op", assertDestinationAcceptsDescendantsAndCurrentValueIsANoOp);
    test("test_insert_static_before_splices_a_chained_edge_line", assertInsertStaticBeforeSplicesAChainedEdgeLine);
    test("test_dirty_text_then_destination_creates_two_ordered_undo_entries", assertDirtyTextThenDestinationCreatesTwoOrderedUndoEntries);
}

describe("destination", registerDestinationTests);
