import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { FilteredRouteViewChoice, chooseFilteredRouteView, dispatchClickWithMouse, readErrorLog, readShownNodeIds } from "../../filtered-route-view-helpers.ts";
import { clickNodeWithMouse, Modifier } from "../../real-input.ts";
import { clickInspectorAction } from "../../inspector-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// A loop back to B_C gives B_C two parents that one view shows together.
// B_S stays a start block after a merge takes B_P into the loop.
const SOURCE = [
    "flowchart TD",
    '  B_P["P"]',
    '  B_S["S"]',
    '  B_C["C"]',
    '  Q_ASK{{"Ask?"}}',
    '  Q_CHOICE_ASK_AGAIN["again"]',
    '  Q_CHOICE_ASK_DONE["done"]',
    '  B_R["R"]',
    '  B_END["End"]',
    "  B_P --> B_C",
    "  B_S --> B_C",
    "  B_C --> Q_ASK",
    "  Q_ASK --> Q_CHOICE_ASK_AGAIN",
    "  Q_ASK --> Q_CHOICE_ASK_DONE",
    "  Q_CHOICE_ASK_AGAIN --> B_R",
    "  B_R --> B_C",
    "  Q_CHOICE_ASK_DONE --> B_END",
];

function replaceLines(replacements: Record<string, string>) {
    return SOURCE.map((line) => replacements[line] ?? line);
}

const CHAIN = ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"];
// B_P is the only start block, so a merge into the loop leaves no start block.
const ONE_START_LOOP = SOURCE.filter((line) => !line.includes("B_S"));

// async function clickButtonInView(view: string, selectedIds: string[], buttonId: string, source: string[] = SOURCE) {
async function clickMenuItemInView(view: string, selectedIds: string[], menuAction: string, source: string[] = SOURCE) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source.join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await chooseFilteredRouteView(view as typeof FilteredRouteViewChoice.OnePath);
    const [firstId, ...moreIds] = selectedIds;
    // A plain click starts a render; in the downstream view it also turns the filter on.
    await executeAndWaitForRender(() => clickNodeWithMouse(firstId!));
    for (const id of moreIds)
        await clickNodeWithMouse(id, Modifier.Meta);
    // await dispatchClickWithMouse(`#${buttonId}`);
    // await executeExpression("editorActionPromise");
    await clickInspectorAction(menuAction);
}

function readBodyLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n%%%%====')[0].split('\\n')");
}

async function assertViewStaysOnWithSelectionDrawn(view: string, selectedIds: string[]) {
    assert.equal(await readErrorLog(), "");
    assert.equal(await executeExpression("state.filteredRouteView.kind"), view);
    const shownIds = await readShownNodeIds();
    assert.deepEqual(selectedIds.filter((id) => !shownIds.includes(id)), []);
}

for (const view of [FilteredRouteViewChoice.OnePath, FilteredRouteViewChoice.Downstream]) {
    test(`test_the_link_button_adds_the_arrow_in_the_${view}_view`, async () => {
        // A block has one outgoing arrow, so the link replaces B_R --> B_C.
        const selectedIds = ["B_R", "Q_ASK"];
        await clickMenuItemInView(view, selectedIds, "link-nodes");
        const lines = await readBodyLines();
        assert.ok(lines.includes("  B_R --> Q_ASK"), lines.join("\n"));
        await assertViewStaysOnWithSelectionDrawn(view, selectedIds);
    });

    test(`test_the_swap_button_swaps_the_two_blocks_in_the_${view}_view`, async () => {
        const selectedIds = ["B_P", "B_R"];
        await clickMenuItemInView(view, selectedIds, "swap-nodes");
        assert.deepEqual(await readBodyLines(), replaceLines({
            "  B_P --> B_C": "  B_R --> B_C",
            "  Q_CHOICE_ASK_AGAIN --> B_R": "  Q_CHOICE_ASK_AGAIN --> B_P",
            "  B_R --> B_C": "  B_P --> B_C",
        }));
        await assertViewStaysOnWithSelectionDrawn(view, selectedIds);
    });

    test(`test_the_merge_button_puts_the_block_into_the_chain_in_the_${view}_view`, async () => {
        const selectedIds = ["B_P", "B_R", "B_C"];
        await clickMenuItemInView(view, selectedIds, "merge-node");
        assert.deepEqual(await readBodyLines(), replaceLines({ "  B_R --> B_C": "  B_R --> B_P" }));
        await assertViewStaysOnWithSelectionDrawn(view, selectedIds);
    });

    test(`test_the_detach_button_takes_the_middle_block_out_in_the_${view}_view`, async () => {
        await clickMenuItemInView(view, ["B_P", "B_C", "Q_ASK"], "detach-node");
        assert.deepEqual(await readBodyLines(), replaceLines({ "  B_P --> B_C": "  B_P --> Q_ASK" }));
        assert.equal(await readErrorLog(), "");
    });

    test(`test_the_panel_drops_the_selected_block_that_leaves_the_${view}_view`, async () => {
        await clickMenuItemInView(view, ["B_A", "B_B", "B_C"], "detach-node", CHAIN);
        assert.equal(await executeExpression("state.filteredRouteView.kind"), view);
        assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_A\nB_C");
    });

    test(`test_the_${view}_view_turns_off_when_a_merge_leaves_no_start_block`, async () => {
        await clickMenuItemInView(view, ["B_P", "B_R", "B_C"], "merge-node", ONE_START_LOOP);
        await assertViewIsOffWithSelectionKept(["B_P", "B_R", "B_C"]);
    });
}

async function assertViewIsOffWithSelectionKept(selectedIds: string[]) {
    assert.equal(await executeExpression("state.filteredRouteView"), null);
    assert.equal(await executeExpression("document.getElementById('filteredRouteViewSelect').value"), "all");
    assert.equal(await executeExpression("codeBox.readOnly"), false);
    assert.equal(await readErrorLog(), "");
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), selectedIds.join("\n"));
}

// A swap of B_X and B_Y gives B_X a shorter route that leaves B_Y out.
const TWO_ROUTES = ["flowchart TD", '  B_S["S"]', '  Q_ASK{{"Ask?"}}', '  Q_CHOICE_ASK_ONE["one"]', '  Q_CHOICE_ASK_TWO["two"]', '  B_X["X"]', '  B_Y["Y"]',
    "  B_S --> Q_ASK", "  Q_ASK --> Q_CHOICE_ASK_ONE", "  Q_ASK --> Q_CHOICE_ASK_TWO", "  Q_CHOICE_ASK_ONE --> B_X", "  B_X --> B_Y", "  Q_CHOICE_ASK_TWO --> B_Y"];

test("test_the_one_block_inspector_shows_when_one_selected_block_stays_in_the_view", async () => {
    await clickMenuItemInView(FilteredRouteViewChoice.Downstream, ["B_X", "B_Y"], "swap-nodes", TWO_ROUTES);
    assert.equal(await executeExpression("state.filteredRouteView.kind"), FilteredRouteViewChoice.Downstream);
    assert.equal((await readShownNodeIds()).includes("B_Y"), false);
    assert.equal(await executeExpression("multiNodeInspector.hidden"), true);
    assert.equal(await executeExpression("nodeInspector.hidden"), false);
    assert.equal(await executeExpression("state.selectedEditorNodeId"), "B_X");
    assert.deepEqual(await executeExpression("state.multiSelectedNodeIds"), []);
});

test("test_the_downstream_view_turns_off_when_a_swap_leaves_no_route_between_the_clicked_blocks", async () => {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: CHAIN.join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await chooseFilteredRouteView(FilteredRouteViewChoice.Downstream);
    // Two plain clicks make B_A and B_C the clicked blocks of the view.
    await executeAndWaitForRender(() => clickNodeWithMouse("B_A"));
    await executeAndWaitForRender(() => clickNodeWithMouse("B_C"));
    await clickNodeWithMouse("B_A", Modifier.Meta);
    // await dispatchClickWithMouse("#multiSwapBtn");
    // await executeExpression("editorActionPromise");
    await clickInspectorAction("swap-nodes");
    await assertViewIsOffWithSelectionKept(["B_C", "B_A"]);
});
