import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { isActionMenuItemShown } from "../../action-menu-helpers.ts";
import { selectNodesAfterLoadingFixtureDiagram } from "./multi-node-actions-helpers.ts";

async function assertTheLinkItemShowsForTwoNodes() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "Q_A");
    assert.equal(await isActionMenuItemShown("link-nodes"), true);
}

async function assertTheLinkItemIsHiddenForThreeNodes() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    assert.equal(await isActionMenuItemShown("link-nodes"), false);
}

async function assertTheLinkItemIsHiddenWhenAlreadyLinked(firstId: string, secondId: string) {
    await selectNodesAfterLoadingFixtureDiagram(firstId, secondId);
    assert.equal(await isActionMenuItemShown("link-nodes"), false);
}

async function assertTheLinkItemShowsAgainForTheNextPairAfterALinkedPair() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await dispatchMouseClickOnNode("B_ONE");
    await dispatchMouseClickOnNode("B_FOUR", Modifier.Meta);
    assert.equal(await isActionMenuItemShown("link-nodes"), true);
}

function registerLinkItemVisibilityTests() {
    test("test_the_link_item_shows_for_two_nodes", assertTheLinkItemShowsForTwoNodes);
    test("test_the_link_item_is_hidden_for_three_nodes", assertTheLinkItemIsHiddenForThreeNodes);
    for (const [firstId, secondId] of [["B_ONE", "B_TWO"], ["Q_A", "Q_CHOICE_A_YES"]] as const) {
        test(`test_the_link_item_is_hidden_when_${firstId}_is_already_linked_to_${secondId}`, assertTheLinkItemIsHiddenWhenAlreadyLinked.bind(null, firstId, secondId));
    }
    test("test_the_link_item_shows_again_for_the_next_pair_after_a_linked_pair", assertTheLinkItemShowsAgainForTheNextPairAfterALinkedPair);
}

function main() {
    registerBrowserHooks(import.meta.url);
    registerLinkItemVisibilityTests();
}

if (import.meta.main) {
    main();
}
