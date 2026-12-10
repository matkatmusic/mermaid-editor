import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getNestedSidePath, getOneSidePath, getReadDiagramState, getThreeParents, listPhoneItems, openWalk, dispatchClickOnSideButtonAndWaitForRemoval } from "./phoneSidePathsHelpers.ts";

async function assertPhoneShowsABadgeWithTheSideNodeCountAboveTheMergeBlock() {
    await openWalk(getOneSidePath());
    assert.deepEqual(await listPhoneItems(), ["B_A", "(2)", "B_B", "B_C"]);
}

async function assertABadgeTapShowsTheSidePathAndAHideButton() {
    await openWalk(getOneSidePath());
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_SIDE1", "B_SIDE2", "hide", "B_B", "B_C"]);
}

async function assertHideClosesTheSidePath() {
    await openWalk(getOneSidePath());
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    await dispatchClickOnSideButtonAndWaitForRemoval("hide");
    assert.deepEqual(await listPhoneItems(), ["B_A", "(2)", "B_B", "B_C"]);
}

async function assertOpenAndHideLeaveTheDiagramTextAndTheUndoStepsAlone() {
    await openWalk(getOneSidePath());
    const stateBefore = await executeExpression(getReadDiagramState());
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    await dispatchClickOnSideButtonAndWaitForRemoval("hide");
    assert.equal(await executeExpression(getReadDiagramState()), stateBefore);
}

async function assertThreeParentsGiveTwoBadgesWithTheirOwnCounts() {
    await openWalk(getThreeParents());
    assert.deepEqual(await listPhoneItems(), ["B_A", "(1)", "(3)", "B_B"]);
}

async function assertAnOpenBadgeLeavesTheOtherBadgeClosed() {
    await openWalk(getThreeParents());
    await dispatchClickOnSideButtonAndWaitForRemoval("(3)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_T1", "B_T2", "B_T3", "(1)", "hide", "B_B"]);
}

async function assertASideNodeWithItsOwnSidePathGetsItsOwnBadge() {
    await openWalk(getNestedSidePath());
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_SIDE1", "(1)", "B_SIDE2", "hide", "B_B", "B_C"]);
    await dispatchClickOnSideButtonAndWaitForRemoval("(1)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_SIDE1", "B_DEEP", "hide", "B_SIDE2", "hide", "B_B", "B_C"]);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_phone_shows_a_badge_with_the_side_node_count_above_the_merge_block", assertPhoneShowsABadgeWithTheSideNodeCountAboveTheMergeBlock);
    test("test_a_badge_tap_shows_the_side_path_and_a_hide_button", assertABadgeTapShowsTheSidePathAndAHideButton);
    test("test_hide_closes_the_side_path", assertHideClosesTheSidePath);
    test("test_open_and_hide_leave_the_diagram_text_and_the_undo_steps_alone", assertOpenAndHideLeaveTheDiagramTextAndTheUndoStepsAlone);
    test("test_three_parents_give_two_badges_with_their_own_counts", assertThreeParentsGiveTwoBadgesWithTheirOwnCounts);
    test("test_an_open_badge_leaves_the_other_badge_closed", assertAnOpenBadgeLeavesTheOtherBadgeClosed);
    test("test_a_side_node_with_its_own_side_path_gets_its_own_badge", assertASideNodeWithItsOwnSidePathGetsItsOwnBadge);
}

if (import.meta.main) {
    main();
}
