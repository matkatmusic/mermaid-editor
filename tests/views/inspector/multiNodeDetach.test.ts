import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { isActionMenuItemShown, openActionMenuOnSelection } from "../../actionMenuHelpers.ts";
import { getChain, triggerClickAndWait, getDetached, getNodes, readBodyLines, readHistoryLength, loadLinesAndSelectNodes } from "./multiNodeDetachMergeHelpers.ts";

async function assertDetachTakesTheMiddleNodeOutOfTheChain(ids: readonly string[]): Promise<void> {
    const [firstId, ...moreIds] = ids;
    await loadLinesAndSelectNodes(getChain(),firstId, ...moreIds);
    const lengthBefore = await readHistoryLength();
    await triggerClickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), getDetached());
    assert.equal(await readHistoryLength(), lengthBefore + 1);
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), ids.join("\n"));
}

async function assertDetachWritesTheArrowsOfOneChainLineOnTwoLines(): Promise<void> {
    await loadLinesAndSelectNodes([...getNodes(), "  B_A --> B_B --> B_C"], "B_A", "B_B", "B_C");
    await triggerClickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), [...getNodes(), "  B_A --> B_C", "  B_B --> B_C"]);
}

async function assertDetachKeepsTheOtherArrowsOfADecision(): Promise<void> {
    const lines = [...getNodes(), '  Q_A{"A?"}', "  Q_A --> B_B", "  Q_A --> B_P", "  B_B --> B_C"];
    await loadLinesAndSelectNodes(lines, "Q_A", "B_B", "B_C");
    await triggerClickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), [...getNodes(), '  Q_A{"A?"}', "  Q_A --> B_C", "  Q_A --> B_P", "  B_B --> B_C"]);
}

async function assertOneUndoTakesADetachBack(): Promise<void> {
    await loadLinesAndSelectNodes(getChain(),"B_A", "B_B", "B_C");
    await triggerClickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), getDetached());
    await triggerClickAndWait("#editorUndoBtn");
    assert.deepEqual(await readBodyLines(), getChain());
}

async function assertTwoFastPushesOfTheDetachButtonAreOneStep(): Promise<void> {
    await loadLinesAndSelectNodes(getChain(),"B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    // await executeExpression("multiDetachBtn.click(); multiDetachBtn.click(); editorActionPromise");
    await openActionMenuOnSelection();
    await executeExpression("(() => { const item = document.querySelector('#viewportMenu button[data-menu-action=\"detach-node\"]'); item.click(); item.click(); })(); editorActionPromise");
    assert.deepEqual(await readBodyLines(), getDetached());
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function assertSecondClickAtTheDetachItemPlaceKeepsTheDetach(): Promise<void> {
    await loadLinesAndSelectNodes(getChain(),"B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    // const center = await executeExpression<{ x: number; y: number }>("(() => { const rect = multiDetachBtn.getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()");
    await openActionMenuOnSelection();
    const center = await executeExpression<{ x: number; y: number }>("(() => { const rect = document.querySelector('#viewportMenu button[data-menu-action=\"detach-node\"]').getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()");
    for (const clickCount of [1, 2]) {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount });
        await executeExpression("editorActionPromise");
    }
    assert.deepEqual(await readBodyLines(), getDetached());
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function assertSinglePushAtTheSamePlaceAfterADetachMergesAgain(): Promise<void> {
    await loadLinesAndSelectNodes(getChain(),"B_A", "B_B", "B_C");
    await triggerClickAndWait("#multiDetachBtn");
    await triggerClickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), getChain());
}

// Disabled: the menu items have no tooltip (task 188).
// test("test_the_detach_button_tells_which_node_it_takes_out", async () => {
//     await loadLinesAndSelectNodes(getChain(),"B_C", "B_B", "B_A");
//     assert.deepEqual(await readButton("multiDetachBtn"), [true, false, "Detach: take B_B out of the chain B_A --> B_B --> B_C"]);
// });

async function assertDetachItemIsHiddenForRefusedSelection(lines: readonly string[], ids: readonly string[], refusal: string): Promise<void> {
    const [firstId, ...moreIds] = ids;
    await loadLinesAndSelectNodes([...lines], firstId, ...moreIds);
    // assert.deepEqual(await readButton("multiDetachBtn"), [true, true, refusal]);
    // assert.equal((await readButton("multiDetachBtn"))[0], false, refusal);
    assert.equal(await isActionMenuItemShown("detach-node"), false, refusal);
}

function registerDetachRefusalTests() {
    const CHAIN_REFUSAL = "Detach needs 3 nodes in one chain: A --> B --> C";
    for (const [name, lines, ids, refusal] of [
        ["two_nodes", getChain(), ["B_A", "B_B"], "Detach needs exactly 3 selected nodes"],
        ["three_nodes_with_no_chain", getChain(), ["B_A", "B_B", "B_P"], CHAIN_REFUSAL],
        ["a_chain_that_closes_to_a_ring", [...getChain(), "  B_C --> B_A"], ["B_A", "B_B", "B_C"], CHAIN_REFUSAL],
        ["a_choice", [...getNodes(), '  Q_CHOICE_A_YES["Yes"]', "  Q_CHOICE_A_YES --> B_B", "  B_B --> B_C"], ["Q_CHOICE_A_YES", "B_B", "B_C"], "Detach does not work with a choice"],
    ] as const) {
        // test(`test_the_detach_button_is_off_for_${name}`, async () => {
        test(`test_the_detach_item_is_hidden_for_${name}`, assertDetachItemIsHiddenForRefusedSelection.bind(null, lines, ids, refusal));
    }
}

function main() {
    registerBrowserHooks(import.meta.url);
    for (const ids of [["B_A", "B_B", "B_C"], ["B_C", "B_A", "B_B"]] as const) {
        test(`test_detach_takes_the_middle_node_out_of_the_chain_selected_${ids.join("_")}`, assertDetachTakesTheMiddleNodeOutOfTheChain.bind(null, ids));
    }
    test("test_detach_writes_the_arrows_of_one_chain_line_on_two_lines", assertDetachWritesTheArrowsOfOneChainLineOnTwoLines);
    test("test_detach_keeps_the_other_arrows_of_a_decision", assertDetachKeepsTheOtherArrowsOfADecision);
    test("test_one_undo_takes_a_detach_back", assertOneUndoTakesADetachBack);
    test("test_two_fast_pushes_of_the_detach_button_are_one_step", assertTwoFastPushesOfTheDetachButtonAreOneStep);
    test("test_a_second_click_at_the_place_of_the_detach_item_keeps_the_detach", assertSecondClickAtTheDetachItemPlaceKeepsTheDetach);
    test("test_a_single_push_at_the_same_place_after_a_detach_merges_again", assertSinglePushAtTheSamePlaceAfterADetachMergesAgain);
    registerDetachRefusalTests();
}

if (import.meta.main) {
    main();
}
