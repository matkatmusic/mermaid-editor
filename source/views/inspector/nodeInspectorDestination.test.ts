import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { readDestinationState } from "../../../tests/inspectorHelpers.ts";

function getDiagramSource() {
    return 'flowchart TD\n  B_START["Start"]\n  Q_DECISION{"Decide"}\n  Q_CHOICE_DECISION_Y["Yes"]\n  B_LATER["Later"]\n  B_START --> Q_DECISION\n  Q_DECISION --> Q_CHOICE_DECISION_Y\n  Q_CHOICE_DECISION_Y --> B_LATER\n  B_LATER --> Q_DECISION';
}

async function readDestinationStateAfterClickingNode(nodeId: string) {
    await resetEditorFixture();
    await setEditorSource(getDiagramSource());
    await dispatchNodeClick(nodeId);
    return readDestinationState();
}

async function assertListsOtherNodesAndSkipsTheSelectedNode() {
    // Steps: load a diagram, click the choice, then read the destination options.
    const state = await readDestinationStateAfterClickingNode('Q_CHOICE_DECISION_Y');
    const optionValues: string[] = [];
    for (const option of state.options)
        optionValues.push(option.value);
    assert.deepEqual(optionValues, ['', 'new-static', 'new-decision', 'B_START', 'Q_DECISION', 'B_LATER']);
}

async function assertSelectsCurrentDestinationAndLabelsDismissCancel() {
    // Steps: click a node that already has a destination, then read the select value and dismiss button.
    const state = await readDestinationStateAfterClickingNode('B_LATER');
    assert.equal(state.value, 'Q_DECISION');
    assert.equal(state.dismiss, 'Cancel');
}

async function assertHidesTheRowForADecisionNode() {
    // Steps: click the decision node, then read the destination row.
    const state = await readDestinationStateAfterClickingNode('Q_DECISION');
    assert.equal(state.hidden, true);
    assert.equal(state.dismiss, 'Cancel');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_renderNodeDestination_lists_other_nodes_and_skips_the_selected_node", assertListsOtherNodesAndSkipsTheSelectedNode);
    test("test_renderNodeDestination_selects_the_current_destination_and_labels_dismiss_Cancel", assertSelectsCurrentDestinationAndLabelsDismissCancel);
    test("test_renderNodeDestination_hides_the_row_for_a_decision_node", assertHidesTheRowForADecisionNode);
}

if (import.meta.main) {
    main();
}
