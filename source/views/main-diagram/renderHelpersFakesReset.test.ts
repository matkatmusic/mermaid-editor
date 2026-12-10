import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { addFakeDiagramElement, createFakeDomModule, createFakeErrorLineLinksModule, loadRenderHelpersWithFakeDom, resetSelectionState } from "./renderHelpersFakes.ts";

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../editor-drawer/errorLineLinks.ts", createFakeErrorLineLinksModule);
}

async function assertResetSelectionStateEmptiesTheDiagramElements() {
    // Scenario: resetSelectionState removes all diagram elements from the harness.  Step: the harness holds one element.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    addFakeDiagramElement(harness, "A");
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: the harness holds no element.
    assert.equal(harness.diagramElements.length, 0);
}
test("resetSelectionState empties the diagram elements", assertResetSelectionStateEmptiesTheDiagramElements);

async function assertResetSelectionStateClearsTheSelectedNodeAndSubgraph() {
    // Scenario: resetSelectionState clears the selected node and the selected subgraph.  Step: a node and a subgraph are selected.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    state.selectedEditorNodeId = "A";
    state.selectedSubgraphId = "GROUP_ONE";
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: both are null.
    assert.equal(state.selectedEditorNodeId, null);
    assert.equal(state.selectedSubgraphId, null);
}
test("resetSelectionState clears the selected node and subgraph", assertResetSelectionStateClearsTheSelectedNodeAndSubgraph);

async function assertResetSelectionStateEmptiesTheMultiSelection() {
    // Scenario: resetSelectionState empties the list of multi selected nodes.  Step: two nodes are multi selected.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    state.multiSelectedNodeIds = ["A", "B"];
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: the list is empty.
    assert.deepEqual(state.multiSelectedNodeIds, []);
}
test("resetSelectionState empties the multi selection", assertResetSelectionStateEmptiesTheMultiSelection);

async function assertResetSelectionStateClearsThePendingRemoval() {
    // Scenario: resetSelectionState clears the pending removal.  Step: a removal is pending.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    state.pendingRemoval = { choices: ["A", "B"], index: 1 } as unknown as typeof state.pendingRemoval;
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: no removal is pending.
    assert.equal(state.pendingRemoval, null);
}
test("resetSelectionState clears the pending removal", assertResetSelectionStateClearsThePendingRemoval);

async function assertResetSelectionStateKeepsACleanStateClean() {
    // Scenario: resetSelectionState on a state that is clean already changes nothing.  Step: reset two times in a row.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    resetSelectionState(harness, state);
    // Step: the state is still clean.
    assert.equal(state.selectedEditorNodeId, null);
    assert.deepEqual(state.multiSelectedNodeIds, []);
    assert.equal(harness.diagramElements.length, 0);
}
test("resetSelectionState keeps a clean state clean", assertResetSelectionStateKeepsACleanStateClean);

if (import.meta.main) {
    main();
}
