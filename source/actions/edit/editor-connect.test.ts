import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../model/editorGraphParse.ts";
import { buildSourceWithArrowAdded, buildSourceWithArrowMoved, buildSourceWithNodesLinked, findArrowReplacedByLink, isAlreadyLinked } from "./editor-connect.ts";
import { findDetachMove } from "./editorDetachMerge.ts";

function parseGraph(lines: string[]) {
    return parseEditorGraph(["flowchart TD", ...lines].join("\n")).graph;
}

function buildChainGraph() {
    return parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"]);
}

function test_arrow_added_puts_a_new_arrow_line_in_the_source(): void {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]']);
    const source = buildSourceWithArrowAdded(graph, "B_A", "B_B");
    assert.ok(source.includes("  B_A --> B_B"));
}

function test_a_block_with_an_arrow_to_another_node_gives_that_arrow_as_the_one_a_link_replaces(): void {
    const graph = buildChainGraph();
    const replacedArrow = findArrowReplacedByLink(graph, "B_A", "B_C");
    assert.equal(replacedArrow?.to, "B_B");
}

function test_a_link_to_the_node_a_block_already_points_to_replaces_no_arrow(): void {
    const graph = buildChainGraph();
    assert.equal(findArrowReplacedByLink(graph, "B_A", "B_B"), undefined);
}

function test_a_decision_never_has_an_arrow_replaced_by_a_link(): void {
    const graph = parseGraph(['  Q_Q1{"Ready?"}', '  Q_CHOICE_1["Yes"]', '  B_A["A"]', "  Q_Q1 --> Q_CHOICE_1"]);
    assert.equal(findArrowReplacedByLink(graph, "Q_Q1", "B_A"), undefined);
}

function test_two_nodes_with_an_arrow_between_them_are_already_linked(): void {
    assert.equal(isAlreadyLinked(buildChainGraph(), "B_A", "B_B"), true);
}

function test_two_nodes_with_no_arrow_between_them_are_not_linked(): void {
    assert.equal(isAlreadyLinked(buildChainGraph(), "B_A", "B_C"), false);
}

function test_a_link_from_a_block_with_an_arrow_moves_that_arrow_to_the_new_node(): void {
    const source = buildSourceWithNodesLinked(buildChainGraph(), "B_A", "B_C");
    assert.ok(source.includes("B_A --> B_C"));
    assert.ok(!source.includes("B_A --> B_B"));
}

function test_a_link_from_a_block_with_no_arrow_adds_an_arrow(): void {
    const source = buildSourceWithNodesLinked(buildChainGraph(), "B_C", "B_A");
    assert.ok(source.includes("B_C --> B_A"));
    assert.ok(source.includes("B_A --> B_B"));
}

function test_arrow_moved_changes_the_end_of_an_arrow_alone_on_its_line(): void {
    const graph = buildChainGraph();
    const move = findDetachMove(graph, ["B_A", "B_B", "B_C"]);
    assert.notEqual(typeof move, "string");
    const source = buildSourceWithArrowMoved(graph, move as Exclude<typeof move, string>);
    assert.ok(source.includes("  B_A --> B_C"));
    assert.ok(!source.includes("B_A --> B_B"));
}

function test_arrow_moved_keeps_the_label_of_an_arrow_on_a_line_with_two_arrows(): void {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A -- "yes" --> B_B --> B_C']);
    const arrow = graph.allEdges[0];
    const source = buildSourceWithArrowMoved(graph, { arrow, newEndId: "B_C", tooltip: "" });
    assert.ok(source.includes('  B_A -- "yes" --> B_C\n  B_B --> B_C'));
}

test("test_arrow_added_puts_a_new_arrow_line_in_the_source", test_arrow_added_puts_a_new_arrow_line_in_the_source);
test("test_a_block_with_an_arrow_to_another_node_gives_that_arrow_as_the_one_a_link_replaces", test_a_block_with_an_arrow_to_another_node_gives_that_arrow_as_the_one_a_link_replaces);
test("test_a_link_to_the_node_a_block_already_points_to_replaces_no_arrow", test_a_link_to_the_node_a_block_already_points_to_replaces_no_arrow);
test("test_a_decision_never_has_an_arrow_replaced_by_a_link", test_a_decision_never_has_an_arrow_replaced_by_a_link);
test("test_two_nodes_with_an_arrow_between_them_are_already_linked", test_two_nodes_with_an_arrow_between_them_are_already_linked);
test("test_two_nodes_with_no_arrow_between_them_are_not_linked", test_two_nodes_with_no_arrow_between_them_are_not_linked);
test("test_a_link_from_a_block_with_an_arrow_moves_that_arrow_to_the_new_node", test_a_link_from_a_block_with_an_arrow_moves_that_arrow_to_the_new_node);
test("test_a_link_from_a_block_with_no_arrow_adds_an_arrow", test_a_link_from_a_block_with_no_arrow_adds_an_arrow);
test("test_arrow_moved_changes_the_end_of_an_arrow_alone_on_its_line", test_arrow_moved_changes_the_end_of_an_arrow_alone_on_its_line);
test("test_arrow_moved_keeps_the_label_of_an_arrow_on_a_line_with_two_arrows", test_arrow_moved_keeps_the_label_of_an_arrow_on_a_line_with_two_arrows);
