import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../model/editorGraphParse.ts";
// import { findDetachMove, findMergeMove } from "./editorDetachMerge.ts";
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

// function test_findDetachMove_of_a_chain_moves_the_first_arrow_to_the_end_of_the_chain() {
//     const move = findDetachMove(buildChainGraph(), ["B_A", "B_B", "B_C"]);
//     assert.deepEqual(typeof move === "string" ? move : { from: move.arrow.from, to: move.arrow.to, newEndId: move.newEndId }, { from: "B_A", to: "B_B", newEndId: "B_C" });
// }
// test("test_findDetachMove_of_a_chain_moves_the_first_arrow_to_the_end_of_the_chain", test_findDetachMove_of_a_chain_moves_the_first_arrow_to_the_end_of_the_chain);
//
// function test_findDetachMove_with_two_nodes_gives_the_text_that_asks_for_three() {
//     assert.equal(findDetachMove(buildChainGraph(), ["B_A", "B_B"]), "Detach needs exactly 3 selected nodes");
// }
// test("test_findDetachMove_with_two_nodes_gives_the_text_that_asks_for_three", test_findDetachMove_with_two_nodes_gives_the_text_that_asks_for_three);
//
// function test_findDetachMove_with_a_choice_gives_the_choice_refusal() {
//     const graph = parseGraph(['  Q_Q1{"Ready?"}', '  Q_CHOICE_1["Yes"]', '  B_A["A"]', "  Q_Q1 --> Q_CHOICE_1", "  Q_CHOICE_1 --> B_A"]);
//     assert.equal(findDetachMove(graph, ["Q_Q1", "Q_CHOICE_1", "B_A"]), "Detach does not work with a choice");
// }
// test("test_findDetachMove_with_a_choice_gives_the_choice_refusal", test_findDetachMove_with_a_choice_gives_the_choice_refusal);
//
// function test_findDetachMove_of_two_parents_with_one_child_gives_the_chain_text() {
//     assert.equal(findDetachMove(buildTwoParentsGraph(), ["B_A", "B_B", "B_C"]), "Detach needs 3 nodes in one chain: A --> B --> C");
// }
// test("test_findDetachMove_of_two_parents_with_one_child_gives_the_chain_text", test_findDetachMove_of_two_parents_with_one_child_gives_the_chain_text);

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
