import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { FilteredRouteViewChoice, dispatchClickWithMouse, readErrorLog, readShownNodeIds } from "../../filteredRouteViewHelpers.ts";
import { getSourceLines, getChainLines, executeMenuActionInView, assertViewIsOffWithSelectionKept } from "./filteredRouteViewMultiNodeButtonsSetup.ts";

function replaceLines(replacements: Record<string, string>) {
    const replacedLines: string[] = [];
    for (const line of getSourceLines())
        replacedLines.push(replacements[line] ?? line);
    return replacedLines;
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

// async function assertDetachButtonTakesTheMiddleBlockOutInView(view: string) {
//     await executeMenuActionInView(view, ["B_P", "B_C", "Q_ASK"], "detach-node");
//     assert.deepEqual(await readBodyLines(), replaceLines({ "  B_P --> B_C": "  B_P --> Q_ASK" }));
//     assert.equal(await readErrorLog(), "");
// }
//
// async function assertPanelDropsTheSelectedBlockThatLeavesTheView(view: string) {
//     await executeMenuActionInView(view, ["B_A", "B_B", "B_C"], "detach-node", getChainLines());
//     assert.equal(await executeExpression("state.filteredRouteView.kind"), view);
//     assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_A\nB_C");
// }

async function assertViewTurnsOffWhenAMergeLeavesNoStartBlock(view: string) {
    await executeMenuActionInView(view, ["B_P", "B_R", "B_C"], "merge-node", getOneStartLoopLines());
    await assertViewIsOffWithSelectionKept(["B_P", "B_R", "B_C"]);
}

function registerTestsForEachView() {
    for (const view of [FilteredRouteViewChoice.OnePath, FilteredRouteViewChoice.Downstream]) {
        test(`test_the_link_button_adds_the_arrow_in_the_${view}_view`, assertLinkButtonAddsTheArrowInView.bind(null, view));
        test(`test_the_swap_button_swaps_the_two_blocks_in_the_${view}_view`, assertSwapButtonSwapsTheTwoBlocksInView.bind(null, view));
        test(`test_the_merge_button_puts_the_block_into_the_chain_in_the_${view}_view`, assertMergeButtonPutsTheBlockIntoTheChainInView.bind(null, view));
        // test(`test_the_detach_button_takes_the_middle_block_out_in_the_${view}_view`, assertDetachButtonTakesTheMiddleBlockOutInView.bind(null, view));
        // test(`test_the_panel_drops_the_selected_block_that_leaves_the_${view}_view`, assertPanelDropsTheSelectedBlockThatLeavesTheView.bind(null, view));
        test(`test_the_${view}_view_turns_off_when_a_merge_leaves_no_start_block`, assertViewTurnsOffWhenAMergeLeavesNoStartBlock.bind(null, view));
    }
}

function registerMultiNodeButtonTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    registerTestsForEachView();
}

describe("multi node buttons", registerMultiNodeButtonTests);
