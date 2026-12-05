import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { NESTED_SIDE_PATH, ONE_SIDE_PATH, READ_DIAGRAM_STATE, THREE_PARENTS, listPhoneItems, openWalk, dispatchClickOnSideButtonAndWaitForRemoval } from "./phone-side-paths-helpers.ts";

async function assertPhoneShowsABadgeWithTheSideNodeCountAboveTheMergeBlock() {
    await openWalk(ONE_SIDE_PATH);
    assert.deepEqual(await listPhoneItems(), ["B_A", "(2)", "B_B", "B_C"]);
}

async function assertABadgeTapShowsTheSidePathAndAHideButton() {
    await openWalk(ONE_SIDE_PATH);
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_SIDE1", "B_SIDE2", "hide", "B_B", "B_C"]);
}

async function assertHideClosesTheSidePath() {
    await openWalk(ONE_SIDE_PATH);
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    await dispatchClickOnSideButtonAndWaitForRemoval("hide");
    assert.deepEqual(await listPhoneItems(), ["B_A", "(2)", "B_B", "B_C"]);
}

async function assertOpenAndHideLeaveTheDiagramTextAndTheUndoStepsAlone() {
    await openWalk(ONE_SIDE_PATH);
    const stateBefore = await executeExpression(READ_DIAGRAM_STATE);
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    await dispatchClickOnSideButtonAndWaitForRemoval("hide");
    assert.equal(await executeExpression(READ_DIAGRAM_STATE), stateBefore);
}

async function assertThreeParentsGiveTwoBadgesWithTheirOwnCounts() {
    await openWalk(THREE_PARENTS);
    assert.deepEqual(await listPhoneItems(), ["B_A", "(1)", "(3)", "B_B"]);
}

async function assertAnOpenBadgeLeavesTheOtherBadgeClosed() {
    await openWalk(THREE_PARENTS);
    await dispatchClickOnSideButtonAndWaitForRemoval("(3)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_T1", "B_T2", "B_T3", "(1)", "hide", "B_B"]);
}

async function assertASideNodeWithItsOwnSidePathGetsItsOwnBadge() {
    await openWalk(NESTED_SIDE_PATH);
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
