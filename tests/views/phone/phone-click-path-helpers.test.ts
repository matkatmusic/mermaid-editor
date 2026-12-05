import { test } from "node:test";
import assert from "node:assert/strict";
import { ONE_START_NODE, START_PROMPT, TWO_START_NODES } from "./phone-click-path-helpers.ts";

test("test_one_start_node_diagram_has_exactly_one_start_block", () => {
    // Scenario: the one-start fixture text holds a single B_ONLY_START block.
    const startBlockLines = ONE_START_NODE.split("\n").filter((line) => line.trim().startsWith('B_ONLY_START["'));
    assert.equal(startBlockLines.length, 1);
});

test("test_two_start_nodes_fixture_is_a_flowchart", () => {
    // Scenario: the phone fixture file loads as non-empty flowchart text.
    assert.match(TWO_START_NODES, /^\s*(---[\s\S]*?---\s*)?flowchart/);
});

test("test_start_prompt_asks_the_user_to_select_a_starting_node", () => {
    // Scenario: the prompt text tells the user to select a starting node.
    assert.match(START_PROMPT, /^Select a starting node/);
});
