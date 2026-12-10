import { test } from "node:test";
import assert from "node:assert/strict";
import { getOneStartNodeText, getStartPrompt, getTwoStartNodesText } from "./phoneClickPathHelpers.ts";

function assertOneStartNodeDiagramHasExactlyOneStartBlock() {
    // Scenario: the one-start fixture text holds a single B_ONLY_START block.
    const startBlockLines: string[] = [];
    for (const line of getOneStartNodeText().split("\n")) {
        const isStartBlockLine = line.trim().startsWith('B_ONLY_START["');
        if (isStartBlockLine) {
            startBlockLines.push(line);
        }
    }
    assert.equal(startBlockLines.length, 1);
}

function assertTwoStartNodesFixtureIsAFlowchart() {
    // Scenario: the phone fixture file loads as non-empty flowchart text.
    assert.match(getTwoStartNodesText(), /^\s*(---[\s\S]*?---\s*)?flowchart/);
}

function assertStartPromptAsksTheUserToSelectAStartingNode() {
    // Scenario: the prompt text tells the user to select a starting node.
    assert.match(getStartPrompt(), /^Select a starting node/);
}

function main(): void {
    test("test_one_start_node_diagram_has_exactly_one_start_block", assertOneStartNodeDiagramHasExactlyOneStartBlock);
    test("test_two_start_nodes_fixture_is_a_flowchart", assertTwoStartNodesFixtureIsAFlowchart);
    test("test_start_prompt_asks_the_user_to_select_a_starting_node", assertStartPromptAsksTheUserToSelectAStartingNode);
}

if (import.meta.main) {
    main();
}
