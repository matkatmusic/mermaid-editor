import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editorGraphParse.ts";
import { buildSourceWithNodesDisconnected } from "./sourceEditDisconnect.ts";

function getThreeBlocksSource() {
    return "flowchart TD\n    B_A[\"a\"]\n    B_B[\"b\"]\n    B_C[\"c\"]\n";
}

function assertDisconnectedBlockAndItsArrowsAreRemoved() {
    const { graph } = parseEditorGraph(`${getThreeBlocksSource()}    B_A --> B_B\n    B_B --> B_C\n`);
    const source = buildSourceWithNodesDisconnected(graph, ["B_B"]);
    assert.equal(source.includes("B_B[\"b\"]"), false);
    assert.equal(source.includes("-->"), false);
    assert.equal(source.includes("B_A[\"a\"]"), true);
    assert.equal(source.includes("B_C[\"c\"]"), true);
}
function assertArrowBetweenOtherBlocksOnTheSameLineStays() {
    const { graph } = parseEditorGraph(`${getThreeBlocksSource()}    B_A --> B_B --> B_C\n`);
    const source = buildSourceWithNodesDisconnected(graph, ["B_A"]);
    assert.equal(source.includes("B_A"), false);
    assert.equal(source.includes("B_B --> B_C"), true);
}

test("test_a_disconnected_block_and_its_arrows_are_removed", assertDisconnectedBlockAndItsArrowsAreRemoved);
test("test_an_arrow_between_two_other_blocks_on_the_same_line_stays", assertArrowBetweenOtherBlocksOnTheSameLineStays);
