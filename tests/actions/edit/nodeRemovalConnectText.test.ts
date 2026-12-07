import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { getFourBlocks, getOneDecision, readArrowLines, removeWithDeleteKey } from "./nodeRemovalHelpers.ts";

async function assertConnectOfBlockKeepsTextOfArrowInto() {
    await removeWithDeleteKey([...getFourBlocks(), '  B_A -- "go" --> B_B', '  B_B --> B_C'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "go" --> B_C']);
}

async function assertConnectOfDecisionKeepsTextOfArrowInto() {
    await removeWithDeleteKey([...getOneDecision(), '  B_A -- "go" --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "go" --> B_C']);
}

async function assertConnectOfBlockGivesNewArrowTextOfArrowOut() {
    await removeWithDeleteKey([...getFourBlocks(), '  B_A --> B_B', '  B_B -- "next" --> B_C'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "next" --> B_C']);
}

async function assertConnectOfBlockWithTwoArrowTextsKeepsTextOfArrowIn() {
    await removeWithDeleteKey([...getFourBlocks(), '  B_A -- "go" --> B_B', '  B_B -- "next" --> B_C'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "go" --> B_C']);
}

async function assertConnectOfDecisionGivesNewArrowTextOfArrowOutOfKeptChoice() {
    await removeWithDeleteKey([...getOneDecision(), '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES -- "next" --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "next" --> B_C']);
}

async function assertConnectOfDecisionKeepsTextOfArrowToKeptChoice() {
    await removeWithDeleteKey([...getOneDecision(), '  B_A --> Q_ASK', '  Q_ASK -- "yes" --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "yes" --> B_C']);
}

function registerNodeRemovalConnectTextTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_connect_of_a_block_keeps_the_text_of_the_arrow_into_it", assertConnectOfBlockKeepsTextOfArrowInto);
    test("test_connect_of_a_decision_keeps_the_text_of_the_arrow_into_it", assertConnectOfDecisionKeepsTextOfArrowInto);
    test("test_connect_of_a_block_gives_the_new_arrow_the_text_of_the_arrow_out", assertConnectOfBlockGivesNewArrowTextOfArrowOut);
    test("test_connect_of_a_block_with_two_arrow_texts_keeps_the_text_of_the_arrow_in", assertConnectOfBlockWithTwoArrowTextsKeepsTextOfArrowIn);
    test("test_connect_of_a_decision_gives_the_new_arrow_the_text_of_the_arrow_out_of_its_kept_choice", assertConnectOfDecisionGivesNewArrowTextOfArrowOutOfKeptChoice);
    test("test_connect_of_a_decision_keeps_the_text_of_the_arrow_to_its_kept_choice", assertConnectOfDecisionKeepsTextOfArrowToKeptChoice);
}

describe("node removal connect text", registerNodeRemovalConnectTextTests);
