import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { readDestinationState } from "../../../tests/inspector-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

function getDiagramSource() {
    return 'flowchart TD\n  B_START["Start"]\n  Q_DECISION{"Decide"}\n  Q_CHOICE_DECISION_Y["Yes"]\n  B_LATER["Later"]\n  B_START --> Q_DECISION\n  Q_DECISION --> Q_CHOICE_DECISION_Y\n  Q_CHOICE_DECISION_Y --> B_LATER\n  B_LATER --> Q_DECISION';
}

async function clickNodeInDiagram(nodeId: string) {
    await resetEditorFixture();
    await setEditorSource(getDiagramSource());
    await dispatchNodeClick(nodeId);
    return readDestinationState();
}

test("test_renderNodeDestination_lists_other_nodes_and_skips_the_selected_node", async () => {
    // Steps: load a diagram, click the choice, then read the destination options.
    const state = await clickNodeInDiagram('Q_CHOICE_DECISION_Y');
    const optionValues: string[] = [];
    for (const option of state.options)
        optionValues.push(option.value);
    assert.deepEqual(optionValues, ['', 'new-static', 'new-decision', 'B_START', 'Q_DECISION', 'B_LATER']);
});

test("test_renderNodeDestination_selects_the_current_destination_and_labels_dismiss_Cancel", async () => {
    // Steps: click a node that already has a destination, then read the select value and dismiss button.
    const state = await clickNodeInDiagram('B_LATER');
    assert.equal(state.value, 'Q_DECISION');
    assert.equal(state.dismiss, 'Cancel');
});

test("test_renderNodeDestination_hides_the_row_for_a_decision_node", async () => {
    // Steps: click the decision node, then read the destination row.
    const state = await clickNodeInDiagram('Q_DECISION');
    assert.equal(state.hidden, true);
    assert.equal(state.dismiss, 'Cancel');
});
