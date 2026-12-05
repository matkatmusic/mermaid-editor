import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";
import { isActionMenuItemShown, openActionMenuOnSelection } from "../../action-menu-helpers.ts";
import { dispatchClickAndWaitForEditorAction, readArrows, readHistoryLength, selectNodesAfterLoadingFixtureDiagram } from "./multi-node-actions-helpers.ts";

async function assertTheLinkItemShowsForTwoNodes() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "Q_A");
    assert.equal(await isActionMenuItemShown("link-nodes"), true);
}

async function assertTheLinkItemIsHiddenForThreeNodes() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    assert.equal(await isActionMenuItemShown("link-nodes"), false);
}

async function assertTheLinkItemAddsOneArrow(firstId: string, secondId: string) {
    await selectNodesAfterLoadingFixtureDiagram(firstId, secondId);
    const arrowsBefore = await readArrows();
    const lengthBefore = await readHistoryLength();
    // await clickAndWait("#multiLinkBtn");
    await triggerInspectorAction("link-nodes");
    assert.deepEqual((await readArrows()).sort(), [...arrowsBefore, `${firstId} --> ${secondId}`].sort());
    assert.equal(await readHistoryLength(), lengthBefore + 1);
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), `${firstId}\n${secondId}`);
}

// function readLinkButtonPictureAndTooltip() {
//     return executeExpression<[boolean, string]>("[document.querySelector('#multiLinkBtn svg .cross') !== null, document.getElementById('multiLinkBtn').title]");
// }

function getArrowsWithoutOneAddingOne(arrowsBefore: string[], arrowToRemove: string, arrowToAdd: string): string[] {
    const expected: string[] = [];
    for (const arrow of arrowsBefore) {
        const isArrowToRemove = arrow === arrowToRemove;
        if (!isArrowToRemove)
            expected.push(arrow);
    }
    expected.push(arrowToAdd);
    return expected;
}

async function assertTheLinkItemReplacesTheArrowOutOfAStaticBlock() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_FOUR");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiLinkBtn");
    await triggerInspectorAction("link-nodes");
    const expected = getArrowsWithoutOneAddingOne(arrowsBefore, "B_ONE --> B_TWO", "B_ONE --> B_FOUR");
    assert.deepEqual((await readArrows()).sort(), expected.sort());
    // getEditorGraph throws for an invalid diagram.
    await executeExpression("getEditorGraph() && mermaid.parse(codeBox.value)");
}

async function assertTheLinkItemReplacesTheArrowOutOfAChoice() {
    await selectNodesAfterLoadingFixtureDiagram("Q_CHOICE_A_YES", "B_ONE");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiLinkBtn");
    await triggerInspectorAction("link-nodes");
    const expected = getArrowsWithoutOneAddingOne(arrowsBefore, "Q_CHOICE_A_YES --> Q_B", "Q_CHOICE_A_YES --> B_ONE");
    assert.deepEqual((await readArrows()).sort(), expected.sort());
}

// Disabled: the Link item has no picture and no tooltip.
// test("test_the_link_button_shows_the_replace_picture_for_a_choice_with_an_arrow_out", async () => {
//     await selectNodesAfterLoadingFixtureDiagram("Q_CHOICE_A_YES", "B_ONE");
//     assert.deepEqual(await readLinkButtonPictureAndTooltip(), [true, "Link: replaces the arrow Q_CHOICE_A_YES --> Q_B"]);
// });

async function assertOneUndoTakesAReplacedArrowBack() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_FOUR");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiLinkBtn");
    await triggerInspectorAction("link-nodes");
    assert.ok(!(await readArrows()).includes("B_ONE --> B_TWO"));
    await dispatchClickAndWaitForEditorAction("#editorUndoBtn");
    assert.deepEqual(await readArrows(), arrowsBefore);
}

// Disabled: the Link item has no picture and no tooltip.
// test("test_the_link_button_shows_the_replace_picture_for_a_static_block_with_an_arrow_out", async () => {
//     await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_FOUR");
//     assert.deepEqual(await readLinkButtonPictureAndTooltip(), [true, "Link: replaces the arrow B_ONE --> B_TWO"]);
// });

async function assertTheLinkItemIsHiddenWhenAlreadyLinked(firstId: string, secondId: string) {
    await selectNodesAfterLoadingFixtureDiagram(firstId, secondId);
    assert.equal(await isActionMenuItemShown("link-nodes"), false);
}

async function countArrowsEqualTo(wantedArrow: string): Promise<number> {
    let matchCount = 0;
    for (const arrow of await readArrows()) {
        const isWantedArrow = arrow === wantedArrow;
        if (isWantedArrow)
            matchCount++;
    }
    return matchCount;
}

async function assertTwoFastClicksOfTheLinkItemAddTheArrowOneTime() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_FOUR");
    await openActionMenuOnSelection();
    await executeExpression("(() => { const item = document.querySelector('#viewportMenu button[data-menu-action=\"link-nodes\"]'); item.click(); item.click(); })(); editorActionPromise");
    assert.equal(await countArrowsEqualTo("B_ONE --> B_FOUR"), 1);
    assert.equal(await isActionMenuItemShown("link-nodes"), false);
}

async function assertTheLinkItemShowsAgainForTheNextPairAfterALinkedPair() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await dispatchMouseClickOnNode("B_ONE");
    await dispatchMouseClickOnNode("B_FOUR", Modifier.Meta);
    assert.equal(await isActionMenuItemShown("link-nodes"), true);
}

// Disabled: the Link item has no picture and no tooltip.
// for (const [name, firstId, secondId] of [["a_decision_selected_first", "Q_A", "Q_B"]] as const) {
//     test(`test_the_link_button_shows_the_add_picture_for_${name}`, async () => {
//         await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_FOUR");
//         await dispatchMouseClickOnNode(firstId);
//         await dispatchMouseClickOnNode(secondId, Modifier.Meta);
//         assert.deepEqual(await readLinkButtonPictureAndTooltip(), [false, "Link: add an arrow from the first selected node to the second"]);
//     });
// }

async function assertAShiftClickOnASecondNodeAddsNoArrow() {
    await selectNodesAfterLoadingFixtureDiagram("Q_A");
    const arrowsBefore = await readArrows();
    await dispatchMouseClickOnNode("Q_B", Modifier.Shift);
    await executeExpression("editorActionPromise");
    assert.deepEqual(await readArrows(), arrowsBefore);
}

function registerLinkItemVisibilityTests() {
    test("test_the_link_item_shows_for_two_nodes", assertTheLinkItemShowsForTwoNodes);
    test("test_the_link_item_is_hidden_for_three_nodes", assertTheLinkItemIsHiddenForThreeNodes);
    for (const [firstId, secondId] of [["B_ONE", "B_TWO"], ["Q_A", "Q_CHOICE_A_YES"]] as const) {
        test(`test_the_link_item_is_hidden_when_${firstId}_is_already_linked_to_${secondId}`, assertTheLinkItemIsHiddenWhenAlreadyLinked.bind(null, firstId, secondId));
    }
    test("test_the_link_item_shows_again_for_the_next_pair_after_a_linked_pair", assertTheLinkItemShowsAgainForTheNextPairAfterALinkedPair);
}

function registerLinkItemArrowTests() {
    for (const [firstId, secondId] of [["Q_A", "Q_B"], ["Q_B", "Q_A"]] as const) {
        test(`test_the_link_item_adds_one_arrow_from_${firstId}_selected_first_to_${secondId}`, assertTheLinkItemAddsOneArrow.bind(null, firstId, secondId));
    }
    test("test_the_link_item_replaces_the_arrow_out_of_a_static_block", assertTheLinkItemReplacesTheArrowOutOfAStaticBlock);
    test("test_the_link_item_replaces_the_arrow_out_of_a_choice", assertTheLinkItemReplacesTheArrowOutOfAChoice);
    test("test_one_undo_takes_a_replaced_arrow_back", assertOneUndoTakesAReplacedArrowBack);
    test("test_two_fast_clicks_of_the_link_item_add_the_arrow_one_time", assertTwoFastClicksOfTheLinkItemAddTheArrowOneTime);
    test("test_a_shift_click_on_a_second_node_adds_no_arrow", assertAShiftClickOnASecondNodeAddsNoArrow);
}

function main() {
    registerBrowserHooks(import.meta.url);
    registerLinkItemVisibilityTests();
    registerLinkItemArrowTests();
}

if (import.meta.main) {
    main();
}
