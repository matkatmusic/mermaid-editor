import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../source/model/editor-graph-parse.ts";
import { findChangedBlockIds } from "../../source/model/changed-blocks.ts";

const THREE_BLOCKS_IN_A_ROW = ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_D["D"]', "  B_A --> B_B", "  B_B --> B_C"];

function parseLines(lines: string[]) {
    return parseEditorGraph(lines.join("\n")).graph;
}

test("test_a_block_whose_arrows_stay_the_same_is_not_a_changed_block", () => {
    // Scenario: a new block goes between B_B and B_C; B_A and the lone B_D keep their arrows.
    const graphBefore = parseLines(THREE_BLOCKS_IN_A_ROW);
    const linesAfter = THREE_BLOCKS_IN_A_ROW.filter((line) => line !== "  B_B --> B_C");
    const sourceAfter = [...linesAfter, '  B_NEW_1["New static block"]', "  B_B --> B_NEW_1", "  B_NEW_1 --> B_C"].join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter).sort(), ["B_B", "B_C", "B_NEW_1"]);
});

test("test_a_block_that_gets_an_arrow_is_a_changed_block", () => {
    const graphBefore = parseLines(THREE_BLOCKS_IN_A_ROW);
    const sourceAfter = [...THREE_BLOCKS_IN_A_ROW, "  B_C --> B_D"].join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter).sort(), ["B_C", "B_D"]);
});

test("test_a_block_that_loses_an_arrow_is_a_changed_block", () => {
    const graphBefore = parseLines(THREE_BLOCKS_IN_A_ROW);
    const sourceAfter = THREE_BLOCKS_IN_A_ROW.filter((line) => line !== "  B_B --> B_C").join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter).sort(), ["B_B", "B_C"]);
});

test("test_a_block_that_the_action_removes_is_a_changed_block", () => {
    const graphBefore = parseLines(THREE_BLOCKS_IN_A_ROW);
    const sourceAfter = THREE_BLOCKS_IN_A_ROW.filter((line) => !line.includes("B_D")).join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter), ["B_D"]);
});

test("test_an_action_that_changes_no_arrow_and_no_block_changes_no_block", () => {
    const graphBefore = parseLines(THREE_BLOCKS_IN_A_ROW);
    assert.deepEqual(findChangedBlockIds(graphBefore, THREE_BLOCKS_IN_A_ROW.join("\n")), []);
});

test("test_an_arrow_that_changes_only_its_text_keeps_its_two_blocks_unchanged", () => {
    const graphBefore = parseLines(THREE_BLOCKS_IN_A_ROW);
    const sourceAfter = THREE_BLOCKS_IN_A_ROW.map((line) => line === "  B_A --> B_B" ? '  B_A -- "go" --> B_B' : line).join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter), []);
});
