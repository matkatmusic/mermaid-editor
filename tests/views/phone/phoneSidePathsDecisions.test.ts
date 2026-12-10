import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getDecisionSidePath, getDiamond, getLongBranches, listPhoneItems, listSideButtonTexts, openWalk, dispatchClickOnSideButtonAndWaitForRemoval, openWalkAndAnswerYesToTheEnd } from "./phoneSidePathsHelpers.ts";

async function test_assertSidePathWithDecisionShowsOnlyTheChoiceThatLeadsHere(): Promise<void> {
    await openWalk(getDecisionSidePath());
    await dispatchClickOnSideButtonAndWaitForRemoval("(3)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_START", "Q_SIDE", "Q_CHOICE_SIDE_YES", "hide", "B_B"]);
}

async function test_assertChoiceAlreadyOnThePhoneGivesNoBadge(): Promise<void> {
    await openWalk(getDiamond());
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=Q_CHOICE_ASK_YES]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=B_END]') !== null");
    assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram [data-open-toggle]').length"), 0);
}

async function test_assertLongBranchesThatJoinAgainGiveNoBadge(): Promise<void> {
    await openWalkAndAnswerYesToTheEnd(getLongBranches());
    assert.deepEqual(await listSideButtonTexts(), []);
}

async function test_assertOnlyParentWithNoCommonAncestorWithMainPathGetsBadge(): Promise<void> {
    await openWalkAndAnswerYesToTheEnd([...getLongBranches(),"B_OTHER --> B_END"]);
    assert.deepEqual(await listSideButtonTexts(), ["(1)"]);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_side_path_with_a_decision_shows_only_the_choice_that_leads_here", test_assertSidePathWithDecisionShowsOnlyTheChoiceThatLeadsHere);
    test("test_a_choice_that_is_already_on_the_phone_gives_no_badge", test_assertChoiceAlreadyOnThePhoneGivesNoBadge);
    test("test_long_branches_that_join_again_give_no_badge", test_assertLongBranchesThatJoinAgainGiveNoBadge);
    test("test_only_the_parent_with_no_common_ancestor_with_the_main_path_gets_a_badge", test_assertOnlyParentWithNoCommonAncestorWithMainPathGetsBadge);
}

if (import.meta.main) {
    main();
}
