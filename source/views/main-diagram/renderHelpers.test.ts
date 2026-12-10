import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { addFakeDiagramElement, createFakeDomModule, createFakeErrorLineLinksModule, loadRenderHelpersWithFakeDom, resetSelectionState } from "./renderHelpersFakes.ts";

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../editor-drawer/errorLineLinks.ts", createFakeErrorLineLinksModule);
}

async function assertRenderEditorSelectionMarksSelectedNode() {
    const { renderHelpers, state, harness } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    const selected = addFakeDiagramElement(harness, "diagram-1-flowchart-A-0");
    const other = addFakeDiagramElement(harness, "diagram-1-flowchart-B-1");
    state.selectedEditorNodeId = "A";
    renderHelpers.renderEditorSelection();
    assert.equal(selected.classNames.has("editor-selected"), true);
    assert.equal(other.classNames.has("editor-selected"), false);
}
test("renderEditorSelection marks the selected node", assertRenderEditorSelectionMarksSelectedNode);

async function assertRenderEditorSelectionClearsOldMarks() {
    const { renderHelpers, state, harness } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    const old = addFakeDiagramElement(harness, "diagram-1-flowchart-A-0", ["editor-selected", "editor-preview"]);
    renderHelpers.renderEditorSelection();
    assert.equal(old.classNames.has("editor-selected"), false);
    assert.equal(old.classNames.has("editor-preview"), false);
}
test("renderEditorSelection clears the old selection marks", assertRenderEditorSelectionClearsOldMarks);

async function assertRenderEditorSelectionShowsBadgeForTwoNodes() {
    const { renderHelpers, state, harness } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    state.multiSelectedNodeIds = ["A", "B"];
    renderHelpers.renderEditorSelection();
    assert.equal(harness.multiSelectBadge.hidden, false);
    assert.equal(harness.multiSelectBadge.textContent, "selected: 2 nodes");
}
test("renderEditorSelection shows the badge for two selected nodes", assertRenderEditorSelectionShowsBadgeForTwoNodes);

async function assertRenderEditorSelectionHidesBadgeForOneNode() {
    const { renderHelpers, state, harness } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    state.multiSelectedNodeIds = ["A"];
    renderHelpers.renderEditorSelection();
    assert.equal(harness.multiSelectBadge.hidden, true);
}
test("renderEditorSelection hides the badge for one selected node", assertRenderEditorSelectionHidesBadgeForOneNode);

async function assertRenderEditorSelectionMarksSelectedSubgraph() {
    const { renderHelpers, state, harness } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    const cluster = addFakeDiagramElement(harness, "cluster-diagram-1-GROUP_ONE");
    state.selectedSubgraphId = "GROUP_ONE";
    renderHelpers.renderEditorSelection();
    assert.equal(cluster.classNames.has("editor-selected"), true);
}
test("renderEditorSelection marks the selected subgraph", assertRenderEditorSelectionMarksSelectedSubgraph);

async function assertRenderEditorSelectionPreviewsNodeChosenForRemoval() {
    const { renderHelpers, state, harness } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    const target = addFakeDiagramElement(harness, "diagram-1-flowchart-B-1");
    addFakeDiagramElement(harness, "diagram-1-flowchart-A-0");
    state.pendingRemoval = { choices: ["A", "B"], index: 1 } as unknown as typeof state.pendingRemoval;
    renderHelpers.renderEditorSelection();
    assert.equal(target.classNames.has("editor-preview"), true);
}
test("renderEditorSelection previews the node chosen for removal", assertRenderEditorSelectionPreviewsNodeChosenForRemoval);

if (import.meta.main) {
    main();
}
