import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { isActionMenuItemShown, openActionMenuOnSelection } from "../../actionMenuHelpers.ts";
import { getChain, triggerClickAndWait, getDetached, getNodes, readBodyLines, readHistoryLength, loadLinesAndSelectNodes } from "./multiNodeDetachMergeHelpers.ts";

async function assertMergePutsOneNodeIntoTheMiddle(lines: readonly string[], ids: readonly string[], expected: readonly string[]) {
    const [firstId, ...moreIds] = ids;
    await loadLinesAndSelectNodes([...lines], firstId, ...moreIds);
    const lengthBefore = await readHistoryLength();
    await triggerClickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), expected);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function assertDetachThenMergeGivesTheFirstTextAgain() {
    await loadLinesAndSelectNodes(getChain(),"B_A", "B_B", "B_C");
    await triggerClickAndWait("#multiDetachBtn");
    await triggerClickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), getChain());
}

async function assertOneUndoTakesAMergeBack() {
    await loadLinesAndSelectNodes(getDetached(),"B_A", "B_B", "B_C");
    await triggerClickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), getChain());
    await triggerClickAndWait("#editorUndoBtn");
    assert.deepEqual(await readBodyLines(), getDetached());
}

async function assertTwoFastPushesOfTheMergeButtonAreOneStep() {
    await loadLinesAndSelectNodes(getDetached(),"B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    // await executeExpression("multiMergeBtn.click(); multiMergeBtn.click(); editorActionPromise");
    await openActionMenuOnSelection();
    await executeExpression("(() => { const item = document.querySelector('#viewportMenu button[data-menu-action=\"merge-node\"]'); item.click(); item.click(); })(); editorActionPromise");
    assert.deepEqual(await readBodyLines(), getChain());
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function assertMergeItemIsHidden(lines: readonly string[], ids: readonly string[], refusal: string) {
    const [firstId, ...moreIds] = ids;
    await loadLinesAndSelectNodes([...lines], firstId, ...moreIds);
    // assert.deepEqual(await readButton("multiMergeBtn"), [true, true, refusal]);
    // assert.equal((await readButton("multiMergeBtn"))[0], false, refusal);
    assert.equal(await isActionMenuItemShown("merge-node"), false, refusal);
}

function registerMergeIntoTheMiddleTests() {
    const aHasAParent = [...getNodes(), "  B_P --> B_A", "  B_A --> B_C", "  B_B --> B_C"];
    const aInTheChainOfP = [...getNodes(), "  B_P --> B_A", "  B_A --> B_B", "  B_B --> B_C"];

    for (const [name, lines, ids, expected] of [
        ["detach_result_selected_A_first", getDetached(), ["B_A", "B_B", "B_C"], getChain()],
        ["detach_result_with_the_child_selected_first", getDetached(), ["B_C", "B_A", "B_B"], getChain()],
        ["detach_result_selected_B_first", getDetached(), ["B_B", "B_A", "B_C"], [...getNodes(), '  B_A -- "go" --> B_C', "  B_B --> B_A"]],
        ["one_parentless_node_selected_second", aHasAParent, ["B_A", "B_B", "B_C"], aInTheChainOfP],
        ["one_parentless_node_selected_first", aHasAParent, ["B_B", "B_A", "B_C"], aInTheChainOfP],
    ] as const) {
        test(`test_merge_of_${name}_puts_one_node_into_the_middle`, assertMergePutsOneNodeIntoTheMiddle.bind(null, lines, ids, expected));
    }
}

function registerMergeUndoAndDoublePushTests() {
    test("test_detach_then_merge_of_the_same_selection_gives_the_first_text_again", assertDetachThenMergeGivesTheFirstTextAgain);
    test("test_one_undo_takes_a_merge_back", assertOneUndoTakesAMergeBack);
    test("test_two_fast_pushes_of_the_merge_button_are_one_step", assertTwoFastPushesOfTheMergeButtonAreOneStep);

    // Disabled: the menu items have no tooltip (task 188).
    // test("test_the_merge_button_tells_which_node_goes_into_the_middle", async () => {
    //     await loadLinesAndSelectNodes(getDetached(),"B_A", "B_B", "B_C");
    //     assert.deepEqual(await readButton("multiMergeBtn"), [true, false, "Merge: put B_B between B_A and B_C"]);
    // });
}

function registerMergeItemHiddenTests() {
    const childRefusal = "Merge needs two of the 3 nodes to point to the third";
    for (const [name, lines, ids, refusal] of [
        ["two_nodes", getDetached(), ["B_A", "B_B"], "Merge needs exactly 3 selected nodes"],
        ["a_chain", getChain(), ["B_A", "B_B", "B_C"], childRefusal],
        ["a_third_arrow_among_the_nodes", [...getDetached(), "  B_C --> B_A"], ["B_A", "B_B", "B_C"], childRefusal],
        ["two_nodes_that_have_parents", [...getNodes(), '  B_Q["Q"]', "  B_P --> B_A", "  B_Q --> B_B", "  B_A --> B_C", "  B_B --> B_C"], ["B_A", "B_B", "B_C"], "Merge needs a node without a parent: B_A and B_B both have one"],
        ["a_choice", [...getNodes(), '  Q_CHOICE_A_YES["Yes"]', "  Q_CHOICE_A_YES --> B_C", "  B_B --> B_C"], ["Q_CHOICE_A_YES", "B_B", "B_C"], "Merge does not work with a choice"],
    ] as const) {
        // test(`test_the_merge_button_is_off_for_${name}`, async () => {
        test(`test_the_merge_item_is_hidden_for_${name}`, assertMergeItemIsHidden.bind(null, lines, ids, refusal));
    }

    // Disabled: the panel has no action buttons (task 188).
    // test("test_every_multiple_node_button_lies_inside_the_inspector", async () => {
    //     await loadLinesAndSelectNodes(getChain(),"B_A", "B_B");
    //     const outsideIds = await executeExpression<string[]>("(() => { const panel = nodeInspector.getBoundingClientRect(); return [...document.querySelectorAll('#multiNodeButtons button')].filter((button) => button.checkVisibility()).filter((button) => { const box = button.getBoundingClientRect(); return box.bottom > panel.bottom || box.right > panel.right; }).map((button) => button.id || button.dataset.action); })()");
    //     assert.deepEqual(outsideIds, []);
    // });
}

function registerMultiNodeMergeTests() {
    registerBrowserHooks(import.meta.url);
    registerMergeIntoTheMiddleTests();
    registerMergeUndoAndDoublePushTests();
    registerMergeItemHiddenTests();
}

describe("multi node merge", registerMultiNodeMergeTests);
