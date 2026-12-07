import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { FilteredRouteViewChoice, selectFilteredRouteView, readShownNodeIds } from "../../filtered-route-view-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";
import { getChainLines, createNodeClickAction, executeMenuActionInView, assertViewIsOffWithSelectionKept } from "./filtered-route-view-multi-node-buttons-setup.ts";

function getTwoRoutesLines(): string[] {
    // A swap of B_X and B_Y gives B_X a shorter route that leaves B_Y out.
    return ["flowchart TD", '  B_S["S"]', '  Q_ASK{{"Ask?"}}', '  Q_CHOICE_ASK_ONE["one"]', '  Q_CHOICE_ASK_TWO["two"]', '  B_X["X"]', '  B_Y["Y"]',
        "  B_S --> Q_ASK", "  Q_ASK --> Q_CHOICE_ASK_ONE", "  Q_ASK --> Q_CHOICE_ASK_TWO", "  Q_CHOICE_ASK_ONE --> B_X", "  B_X --> B_Y", "  Q_CHOICE_ASK_TWO --> B_Y"];
}

async function assertOneBlockInspectorShowsWhenOneSelectedBlockStaysInTheView() {
    await executeMenuActionInView(FilteredRouteViewChoice.Downstream, ["B_X", "B_Y"], "swap-nodes", getTwoRoutesLines());
    assert.equal(await executeExpression("state.filteredRouteView.kind"), FilteredRouteViewChoice.Downstream);
    assert.equal((await readShownNodeIds()).includes("B_Y"), false);
    assert.equal(await executeExpression("multiNodeInspector.hidden"), true);
    assert.equal(await executeExpression("nodeInspector.hidden"), false);
    assert.equal(await executeExpression("state.selectedEditorNodeId"), "B_X");
    assert.deepEqual(await executeExpression("state.multiSelectedNodeIds"), []);
}

async function assertDownstreamViewTurnsOffWhenASwapLeavesNoRouteBetweenTheClickedBlocks() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: getChainLines().join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    // Two plain clicks make B_A and B_C the clicked blocks of the view.
    await executeAndWaitForRender(createNodeClickAction("B_A"));
    await executeAndWaitForRender(createNodeClickAction("B_C"));
    await dispatchMouseClickOnNode("B_A", Modifier.Meta);
    // await dispatchClickWithMouse("#multiSwapBtn");
    // await executeExpression("editorActionPromise");
    await triggerInspectorAction("swap-nodes");
    await assertViewIsOffWithSelectionKept(["B_C", "B_A"]);
}

function registerMultiNodeButtonSelectionChangeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_one_block_inspector_shows_when_one_selected_block_stays_in_the_view", assertOneBlockInspectorShowsWhenOneSelectedBlockStaysInTheView);
    test("test_the_downstream_view_turns_off_when_a_swap_leaves_no_route_between_the_clicked_blocks", assertDownstreamViewTurnsOffWhenASwapLeavesNoRouteBetweenTheClickedBlocks);
}

describe("multi node buttons selection changes", registerMultiNodeButtonSelectionChangeTests);
