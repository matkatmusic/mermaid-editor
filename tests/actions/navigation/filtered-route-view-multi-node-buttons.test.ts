import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { FilteredRouteViewChoice, selectFilteredRouteView, dispatchClickWithMouse, readErrorLog, readShownNodeIds } from "../../filtered-route-view-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";

function getSourceNodeLines(): string[] {
    // B_C has two parents because of the loop. B_S stays a start block after a merge.
    return [
        "flowchart TD",
        '  B_P["P"]',
        '  B_S["S"]',
        '  B_C["C"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_ASK_AGAIN["again"]',
        '  Q_CHOICE_ASK_DONE["done"]',
        '  B_R["R"]',
        '  B_END["End"]',
    ];
}

function getSourceArrowLines(): string[] {
    return [
        "  B_P --> B_C",
        "  B_S --> B_C",
        "  B_C --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_AGAIN",
        "  Q_ASK --> Q_CHOICE_ASK_DONE",
        "  Q_CHOICE_ASK_AGAIN --> B_R",
        "  B_R --> B_C",
        "  Q_CHOICE_ASK_DONE --> B_END",
    ];
}

function getSourceLines(): string[] {
    return [...getSourceNodeLines(), ...getSourceArrowLines()];
}

function replaceLines(replacements: Record<string, string>) {
    const replacedLines: string[] = [];
    for (const line of getSourceLines())
        replacedLines.push(replacements[line] ?? line);
    return replacedLines;
}

function getChainLines(): string[] {
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"];
}

function getOneStartLoopLines(): string[] {
    // B_P is the only start block, so a merge into the loop leaves no start block.
    const oneStartLoopLines: string[] = [];
    for (const line of getSourceLines()) {
        const isStartBlockLine = line.includes("B_S");
        if (!isStartBlockLine)
            oneStartLoopLines.push(line);
    }
    return oneStartLoopLines;
}

function createNodeClickAction(nodeId: string) {
    return () => dispatchMouseClickOnNode(nodeId);
}

// async function clickButtonInView(view: string, selectedIds: string[], buttonId: string, source: string[] = SOURCE) {
async function executeMenuActionInView(view: string, selectedIds: string[], menuAction: string, source: string[] = getSourceLines()) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source.join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await selectFilteredRouteView(view as typeof FilteredRouteViewChoice.OnePath);
    const [firstId, ...moreIds] = selectedIds;
    // A plain click starts a render; in the downstream view it also turns the filter on.
    await executeAndWaitForRender(createNodeClickAction(firstId!));
    for (const id of moreIds)
        await dispatchMouseClickOnNode(id, Modifier.Meta);
    // await dispatchClickWithMouse(`#${buttonId}`);
    // await executeExpression("editorActionPromise");
    await triggerInspectorAction(menuAction);
}

function readBodyLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n%%%%====')[0].split('\\n')");
}

async function assertViewStaysOnWithSelectionDrawn(view: string, selectedIds: string[]) {
    assert.equal(await readErrorLog(), "");
    assert.equal(await executeExpression("state.filteredRouteView.kind"), view);
    const shownIds = await readShownNodeIds();
    const hiddenSelectedIds: string[] = [];
    for (const id of selectedIds) {
        const isHidden = !shownIds.includes(id);
        if (isHidden)
            hiddenSelectedIds.push(id);
    }
    assert.deepEqual(hiddenSelectedIds, []);
}

async function assertLinkButtonAddsTheArrowInView(view: string) {
    // A block has one outgoing arrow, so the link replaces B_R --> B_C.
    const selectedIds = ["B_R", "Q_ASK"];
    await executeMenuActionInView(view, selectedIds, "link-nodes");
    const lines = await readBodyLines();
    assert.ok(lines.includes("  B_R --> Q_ASK"), lines.join("\n"));
    await assertViewStaysOnWithSelectionDrawn(view, selectedIds);
}

async function assertSwapButtonSwapsTheTwoBlocksInView(view: string) {
    const selectedIds = ["B_P", "B_R"];
    await executeMenuActionInView(view, selectedIds, "swap-nodes");
    assert.deepEqual(await readBodyLines(), replaceLines({
        "  B_P --> B_C": "  B_R --> B_C",
        "  Q_CHOICE_ASK_AGAIN --> B_R": "  Q_CHOICE_ASK_AGAIN --> B_P",
        "  B_R --> B_C": "  B_P --> B_C",
    }));
    await assertViewStaysOnWithSelectionDrawn(view, selectedIds);
}

async function assertMergeButtonPutsTheBlockIntoTheChainInView(view: string) {
    const selectedIds = ["B_P", "B_R", "B_C"];
    await executeMenuActionInView(view, selectedIds, "merge-node");
    assert.deepEqual(await readBodyLines(), replaceLines({ "  B_R --> B_C": "  B_R --> B_P" }));
    await assertViewStaysOnWithSelectionDrawn(view, selectedIds);
}

async function assertDetachButtonTakesTheMiddleBlockOutInView(view: string) {
    await executeMenuActionInView(view, ["B_P", "B_C", "Q_ASK"], "detach-node");
    assert.deepEqual(await readBodyLines(), replaceLines({ "  B_P --> B_C": "  B_P --> Q_ASK" }));
    assert.equal(await readErrorLog(), "");
}

async function assertPanelDropsTheSelectedBlockThatLeavesTheView(view: string) {
    await executeMenuActionInView(view, ["B_A", "B_B", "B_C"], "detach-node", getChainLines());
    assert.equal(await executeExpression("state.filteredRouteView.kind"), view);
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_A\nB_C");
}

async function assertViewTurnsOffWhenAMergeLeavesNoStartBlock(view: string) {
    await executeMenuActionInView(view, ["B_P", "B_R", "B_C"], "merge-node", getOneStartLoopLines());
    await assertViewIsOffWithSelectionKept(["B_P", "B_R", "B_C"]);
}

async function assertViewIsOffWithSelectionKept(selectedIds: string[]) {
    assert.equal(await executeExpression("state.filteredRouteView"), null);
    assert.equal(await executeExpression("document.getElementById('filteredRouteViewSelect').value"), "all");
    assert.equal(await executeExpression("codeBox.readOnly"), false);
    assert.equal(await readErrorLog(), "");
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), selectedIds.join("\n"));
}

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
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: getChainLines().join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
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

function registerTestsForEachView() {
    for (const view of [FilteredRouteViewChoice.OnePath, FilteredRouteViewChoice.Downstream]) {
        test(`test_the_link_button_adds_the_arrow_in_the_${view}_view`, assertLinkButtonAddsTheArrowInView.bind(null, view));
        test(`test_the_swap_button_swaps_the_two_blocks_in_the_${view}_view`, assertSwapButtonSwapsTheTwoBlocksInView.bind(null, view));
        test(`test_the_merge_button_puts_the_block_into_the_chain_in_the_${view}_view`, assertMergeButtonPutsTheBlockIntoTheChainInView.bind(null, view));
        test(`test_the_detach_button_takes_the_middle_block_out_in_the_${view}_view`, assertDetachButtonTakesTheMiddleBlockOutInView.bind(null, view));
        test(`test_the_panel_drops_the_selected_block_that_leaves_the_${view}_view`, assertPanelDropsTheSelectedBlockThatLeavesTheView.bind(null, view));
        test(`test_the_${view}_view_turns_off_when_a_merge_leaves_no_start_block`, assertViewTurnsOffWhenAMergeLeavesNoStartBlock.bind(null, view));
    }
}

function registerMultiNodeButtonTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    registerTestsForEachView();
    test("test_the_one_block_inspector_shows_when_one_selected_block_stays_in_the_view", assertOneBlockInspectorShowsWhenOneSelectedBlockStaysInTheView);
    test("test_the_downstream_view_turns_off_when_a_swap_leaves_no_route_between_the_clicked_blocks", assertDownstreamViewTurnsOffWhenASwapLeavesNoRouteBetweenTheClickedBlocks);
}

describe("multi node buttons", registerMultiNodeButtonTests);
