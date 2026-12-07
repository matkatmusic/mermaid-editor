import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";
import { resetEditorToThreeBlocks, getBadgeState } from "./multiSelectBadgeState.ts";

async function assertBadgeShowsTheCountWhileTwoNodesAreSelected() {
    // Scenario: plain click B_A, Cmd-click B_B.
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    const badge = await getBadgeState();
    assert.equal(badge.visible, true);
    assert.equal(badge.text, "selected: 2 nodes");
}

async function assertBadgeCountFollowsAThirdSelectedNode() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    assert.equal((await getBadgeState()).text, "selected: 3 nodes");
}

async function assertBadgeIsHiddenWhileOneNodeIsSelected() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    const badge = await getBadgeState();
    assert.equal(badge.exists, true);
    assert.equal(badge.visible, false);
}

async function assertBadgeIsHiddenWhileNoNodeIsSelected() {
    await resetEditorToThreeBlocks();
    const badge = await getBadgeState();
    assert.equal(badge.exists, true);
    assert.equal(badge.visible, false);
}

async function assertBadgeGoesAwayWhenCmdClickLeavesOneNode() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    assert.equal((await getBadgeState()).visible, false);
}

async function assertBadgeGoesAwayOnEscape() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchKeyPress(KeyName.Escape);
    assert.equal((await getBadgeState()).visible, false);
}

function registerMultiSelectBadgeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_badge_shows_the_count_while_two_nodes_are_selected", assertBadgeShowsTheCountWhileTwoNodesAreSelected);
    test("test_badge_count_follows_a_third_selected_node", assertBadgeCountFollowsAThirdSelectedNode);
    test("test_badge_is_hidden_while_one_node_is_selected", assertBadgeIsHiddenWhileOneNodeIsSelected);
    test("test_badge_is_hidden_while_no_node_is_selected", assertBadgeIsHiddenWhileNoNodeIsSelected);
    test("test_badge_goes_away_when_cmd_click_leaves_one_node", assertBadgeGoesAwayWhenCmdClickLeavesOneNode);
    test("test_badge_goes_away_on_escape", assertBadgeGoesAwayOnEscape);
}

describe("multi select badge", registerMultiSelectBadgeTests);
