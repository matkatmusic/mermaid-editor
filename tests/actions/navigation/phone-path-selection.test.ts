import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";

function getOneStartNodeSource(): string {
    return [
        "flowchart TD",
        '  B_ONLY_START["Only start"]',
        '  Q_ONLY_ASK{"Ask?"}',
        '  Q_CHOICE_ONLY_ASK_YES["Yes"]',
        '  Q_CHOICE_ONLY_ASK_NO["No"]',
        '  B_ONLY_END["End"]',
        "  B_ONLY_START --> Q_ONLY_ASK",
        "  Q_ONLY_ASK --> Q_CHOICE_ONLY_ASK_YES --> B_ONLY_END",
        "  Q_ONLY_ASK --> Q_CHOICE_ONLY_ASK_NO --> B_ONLY_END",
        "",
    ].join("\n");
}

async function assertClickingMainViewBlockSetsPhoneStartAndClickedNode() {
    // Scenario: a click on the end block makes the phone walk from the only start node to that block.
    await resetEditorFixture();
    await setEditorSource(getOneStartNodeSource());
    await dispatchMouseClickOnNode("B_ONLY_END");
    assert.equal(await executeExpression("phoneStartNodeId"), "B_ONLY_START");
    assert.equal(await executeExpression("phoneClickedNodeId"), "B_ONLY_END");
}

function registerPhonePathSelectionTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_a_main_view_block_sets_the_phone_start_node_and_clicked_node", assertClickingMainViewBlockSetsPhoneStartAndClickedNode);
}

describe("phone path selection", registerPhonePathSelectionTests);
