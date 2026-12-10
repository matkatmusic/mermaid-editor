import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../model/editorGraphParse.ts";
import { findMergeMove } from "./editorDetachMerge.ts";

function parseGraph(lines: string[]) {
    return parseEditorGraph(["flowchart TD", ...lines].join("\n")).graph;
}

function buildChainGraph() {
    return parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"]);
}

function buildTwoParentsGraph() {
    return parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_C", "  B_B --> B_C"]);
}


function test_merge_puts_the_node_selected_second_between_the_other_parent_and_the_child() {
    const move = findMergeMove(buildTwoParentsGraph(), ["B_A", "B_B", "B_C"]);
    assert.deepEqual(typeof move === "string" ? move : { from: move.arrow.from, to: move.arrow.to, newEndId: move.newEndId }, { from: "B_A", to: "B_C", newEndId: "B_B" });
}
test("test_merge_puts_the_node_selected_second_between_the_other_parent_and_the_child", test_merge_puts_the_node_selected_second_between_the_other_parent_and_the_child);

function test_merge_of_a_chain_gives_the_common_child_text() {
    assert.equal(findMergeMove(buildChainGraph(), ["B_A", "B_B", "B_C"]), "Merge needs two of the 3 nodes to point to the third");
}
test("test_merge_of_a_chain_gives_the_common_child_text", test_merge_of_a_chain_gives_the_common_child_text);

function test_merge_where_both_parents_have_a_parent_gives_the_parent_text() {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_X["X"]', '  B_Y["Y"]', "  B_A --> B_C", "  B_B --> B_C", "  B_X --> B_A", "  B_Y --> B_B"]);
    assert.equal(findMergeMove(graph, ["B_A", "B_B", "B_C"]), "Merge needs a node without a parent: B_A and B_B both have one");
}
test("test_merge_where_both_parents_have_a_parent_gives_the_parent_text", test_merge_where_both_parents_have_a_parent_gives_the_parent_text);
