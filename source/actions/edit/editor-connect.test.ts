import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../model/editor-graph-parse.ts";
import { buildSourceWithArrowAdded, buildSourceWithArrowMoved, buildSourceWithNodesLinked, findArrowReplacedByLink, findDetachMove, findMergeMove, isAlreadyLinked } from "./editor-connect.ts";

function parseGraph(lines: string[]) {
    return parseEditorGraph(["flowchart TD", ...lines].join("\n")).graph;
}

function buildChainGraph() {
    return parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"]);
}

function buildTwoParentsGraph() {
    return parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_C", "  B_B --> B_C"]);
}

test("test_arrow_added_puts_a_new_arrow_line_in_the_source", () => {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]']);
    const source = buildSourceWithArrowAdded(graph, "B_A", "B_B");
    assert.ok(source.includes("  B_A --> B_B"));
});

test("test_a_block_with_an_arrow_to_another_node_gives_that_arrow_as_the_one_a_link_replaces", () => {
    const graph = buildChainGraph();
    const replacedArrow = findArrowReplacedByLink(graph, "B_A", "B_C");
    assert.equal(replacedArrow?.to, "B_B");
});

test("test_a_link_to_the_node_a_block_already_points_to_replaces_no_arrow", () => {
    const graph = buildChainGraph();
    assert.equal(findArrowReplacedByLink(graph, "B_A", "B_B"), undefined);
});

test("test_a_decision_never_has_an_arrow_replaced_by_a_link", () => {
    const graph = parseGraph(['  Q_Q1{"Ready?"}', '  Q_CHOICE_1["Yes"]', '  B_A["A"]', "  Q_Q1 --> Q_CHOICE_1"]);
    assert.equal(findArrowReplacedByLink(graph, "Q_Q1", "B_A"), undefined);
});

test("test_two_nodes_with_an_arrow_between_them_are_already_linked", () => {
    assert.equal(isAlreadyLinked(buildChainGraph(), "B_A", "B_B"), true);
});

test("test_two_nodes_with_no_arrow_between_them_are_not_linked", () => {
    assert.equal(isAlreadyLinked(buildChainGraph(), "B_A", "B_C"), false);
});

test("test_a_link_from_a_block_with_an_arrow_moves_that_arrow_to_the_new_node", () => {
    const source = buildSourceWithNodesLinked(buildChainGraph(), "B_A", "B_C");
    assert.ok(source.includes("B_A --> B_C"));
    assert.ok(!source.includes("B_A --> B_B"));
});

test("test_a_link_from_a_block_with_no_arrow_adds_an_arrow", () => {
    const source = buildSourceWithNodesLinked(buildChainGraph(), "B_C", "B_A");
    assert.ok(source.includes("B_C --> B_A"));
    assert.ok(source.includes("B_A --> B_B"));
});

test("test_detach_of_a_chain_moves_the_first_arrow_to_the_end_of_the_chain", () => {
    const move = findDetachMove(buildChainGraph(), ["B_A", "B_B", "B_C"]);
    assert.deepEqual(typeof move === "string" ? move : { from: move.arrow.from, to: move.arrow.to, newEndId: move.newEndId }, { from: "B_A", to: "B_B", newEndId: "B_C" });
});

test("test_detach_with_two_nodes_gives_the_text_that_asks_for_three", () => {
    assert.equal(findDetachMove(buildChainGraph(), ["B_A", "B_B"]), "Detach needs exactly 3 selected nodes");
});

test("test_detach_with_a_choice_gives_the_choice_refusal", () => {
    const graph = parseGraph(['  Q_Q1{"Ready?"}', '  Q_CHOICE_1["Yes"]', '  B_A["A"]', "  Q_Q1 --> Q_CHOICE_1", "  Q_CHOICE_1 --> B_A"]);
    assert.equal(findDetachMove(graph, ["Q_Q1", "Q_CHOICE_1", "B_A"]), "Detach does not work with a choice");
});

test("test_detach_of_two_parents_with_one_child_gives_the_chain_text", () => {
    assert.equal(findDetachMove(buildTwoParentsGraph(), ["B_A", "B_B", "B_C"]), "Detach needs 3 nodes in one chain: A --> B --> C");
});

test("test_merge_puts_the_node_selected_second_between_the_other_parent_and_the_child", () => {
    const move = findMergeMove(buildTwoParentsGraph(), ["B_A", "B_B", "B_C"]);
    assert.deepEqual(typeof move === "string" ? move : { from: move.arrow.from, to: move.arrow.to, newEndId: move.newEndId }, { from: "B_A", to: "B_C", newEndId: "B_B" });
});

test("test_merge_of_a_chain_gives_the_common_child_text", () => {
    assert.equal(findMergeMove(buildChainGraph(), ["B_A", "B_B", "B_C"]), "Merge needs two of the 3 nodes to point to the third");
});

test("test_merge_where_both_parents_have_a_parent_gives_the_parent_text", () => {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_X["X"]', '  B_Y["Y"]', "  B_A --> B_C", "  B_B --> B_C", "  B_X --> B_A", "  B_Y --> B_B"]);
    assert.equal(findMergeMove(graph, ["B_A", "B_B", "B_C"]), "Merge needs a node without a parent: B_A and B_B both have one");
});

test("test_arrow_moved_changes_the_end_of_an_arrow_alone_on_its_line", () => {
    const graph = buildChainGraph();
    const move = findDetachMove(graph, ["B_A", "B_B", "B_C"]);
    assert.notEqual(typeof move, "string");
    const source = buildSourceWithArrowMoved(graph, move as Exclude<typeof move, string>);
    assert.ok(source.includes("  B_A --> B_C"));
    assert.ok(!source.includes("B_A --> B_B"));
});

test("test_arrow_moved_keeps_the_label_of_an_arrow_on_a_line_with_two_arrows", () => {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A -- "yes" --> B_B --> B_C']);
    const arrow = graph.allEdges[0];
    const source = buildSourceWithArrowMoved(graph, { arrow, newEndId: "B_C", tooltip: "" });
    assert.ok(source.includes('  B_A -- "yes" --> B_C\n  B_B --> B_C'));
});
