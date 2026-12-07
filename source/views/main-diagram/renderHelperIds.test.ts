import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { createFakeDomModule, createFakeElement, createFakeErrorLineLinksModule, loadRenderHelpersWithFakeDom } from "./renderHelpersFakes.ts";

function loadRenderHelpersWithFakeModules() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../editor-drawer/errorLineLinks.ts", createFakeErrorLineLinksModule);
    return loadRenderHelpersWithFakeDom();
}

async function assertGetEdgeEndsReturnsTheMatchingEdge() {
    const { renderHelpers } = await loadRenderHelpersWithFakeModules();
    const edges: [string, string][] = [["A", "B"], ["B", "C"]];
    const el = createFakeElement("L_B_C_0");
    assert.deepEqual(renderHelpers.getEdgeEnds(el as unknown as Element, edges), ["B", "C"]);
}
test("getEdgeEnds returns the edge whose ids appear in the element id", assertGetEdgeEndsReturnsTheMatchingEdge);

async function assertGetEdgeEndsReturnsEmptyListWithoutMatch() {
    const { renderHelpers } = await loadRenderHelpersWithFakeModules();
    const edges: [string, string][] = [["A", "B"]];
    const el = createFakeElement("L_X_Y_0");
    assert.deepEqual(renderHelpers.getEdgeEnds(el as unknown as Element, edges), []);
}
test("getEdgeEnds returns an empty list when no edge matches the element id", assertGetEdgeEndsReturnsEmptyListWithoutMatch);

async function assertGetNodeIdStripsPrefixAndSuffix() {
    const { renderHelpers } = await loadRenderHelpersWithFakeModules();
    const el = createFakeElement("diagram-1-flowchart-Q_START-12");
    assert.equal(renderHelpers.getNodeId(el as unknown as Element), "Q_START");
}
test("getNodeId strips the flowchart prefix and the numeric suffix", assertGetNodeIdStripsPrefixAndSuffix);

async function assertGetSubgraphIdStripsPrefix() {
    const { renderHelpers } = await loadRenderHelpersWithFakeModules();
    const el = createFakeElement("diagram-3-GROUP_ONE");
    assert.equal(renderHelpers.getSubgraphId(el as unknown as Element), "GROUP_ONE");
}
test("getSubgraphId strips the diagram prefix", assertGetSubgraphIdStripsPrefix);
