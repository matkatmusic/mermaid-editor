import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../model/editorGraphParse.ts";
import { findClassOfNode } from "../../model/classLookup.ts";
import { buildSourceWithArrowAdded, buildSourceWithArrowMoved, buildSourceWithNodesLinked, findArrowReplacedByLink, isAlreadyLinked } from "./editorConnect.ts";
// import { findDetachMove } from "./editorDetachMerge.ts";

function parseGraph(lines: string[]) {
    return parseEditorGraph(["flowchart TD", ...lines].join("\n")).graph;
}

function buildChainGraph() {
    return parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"]);
}

function test_buildSourceWithArrowAdded_puts_a_new_arrow_line_in_the_source(): void {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]']);
    const source = buildSourceWithArrowAdded(graph, "B_A", "B_B");
    assert.ok(source.includes("  B_A --> B_B"));
}

function test_findArrowReplacedByLink_for_a_block_with_an_arrow_to_another_node_gives_that_arrow(): void {
    const graph = buildChainGraph();
    const replacedArrow = findArrowReplacedByLink(graph, "B_A", "B_C");
    assert.equal(replacedArrow?.to, "B_B");
}

function test_findArrowReplacedByLink_to_the_node_a_block_already_points_to_replaces_no_arrow(): void {
    const graph = buildChainGraph();
    assert.equal(findArrowReplacedByLink(graph, "B_A", "B_B"), undefined);
}

function test_findArrowReplacedByLink_never_gives_an_arrow_for_a_decision(): void {
    const graph = parseGraph(['  Q_Q1{"Ready?"}', '  Q_CHOICE_1["Yes"]', '  B_A["A"]', "  Q_Q1 --> Q_CHOICE_1"]);
    assert.equal(findArrowReplacedByLink(graph, "Q_Q1", "B_A"), undefined);
}

function test_isAlreadyLinked_is_true_for_two_nodes_with_an_arrow_between_them(): void {
    assert.equal(isAlreadyLinked(buildChainGraph(), "B_A", "B_B"), true);
}

function test_isAlreadyLinked_is_false_for_two_nodes_with_no_arrow_between_them(): void {
    assert.equal(isAlreadyLinked(buildChainGraph(), "B_A", "B_C"), false);
}

function test_buildSourceWithNodesLinked_from_a_block_with_an_arrow_moves_that_arrow_to_the_new_node(): void {
    const source = buildSourceWithNodesLinked(buildChainGraph(), "B_A", "B_C");
    assert.ok(source.includes("B_A --> B_C"));
    assert.ok(!source.includes("B_A --> B_B"));
}

function test_buildSourceWithNodesLinked_from_a_block_with_no_arrow_adds_an_arrow(): void {
    const source = buildSourceWithNodesLinked(buildChainGraph(), "B_C", "B_A");
    assert.ok(source.includes("B_C --> B_A"));
    assert.ok(source.includes("B_A --> B_B"));
}

function test_buildSourceWithArrowMoved_changes_the_end_of_an_arrow_alone_on_its_line(): void {
    const graph = buildChainGraph();
    // const move = findDetachMove(graph, ["B_A", "B_B", "B_C"]);
    // assert.notEqual(typeof move, "string");
    // const source = buildSourceWithArrowMoved(graph, move as Exclude<typeof move, string>);
    const source = buildSourceWithArrowMoved(graph, { arrow: graph.allEdges[0], newEndId: "B_C", tooltip: "" });
    assert.ok(source.includes("  B_A --> B_C"));
    assert.ok(!source.includes("B_A --> B_B"));
}

function test_buildSourceWithArrowMoved_keeps_the_label_of_an_arrow_on_a_line_with_two_arrows(): void {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A -- "yes" --> B_B --> B_C']);
    const arrow = graph.allEdges[0];
    const source = buildSourceWithArrowMoved(graph, { arrow, newEndId: "B_C", tooltip: "" });
    assert.ok(source.includes('  B_A -- "yes" --> B_C\n  B_B --> B_C'));
}

function moveFirstArrowOfMarkedLineToBlockC(arrowLine: string) {
    const graph = parseGraph(['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  classDef red fill:#f00", arrowLine]);
    const source = buildSourceWithArrowMoved(graph, { arrow: graph.allEdges[0], newEndId: "B_C", tooltip: "" });
    const arrows: string[] = [];
    for (const edge of parseEditorGraph(source).graph.allEdges)
        arrows.push(`${edge.from}>${edge.to}`);
    return { arrows, colorOfB: findClassOfNode(source, "B_B"), colorOfC: findClassOfNode(source, "B_C") };
}

function test_a_moved_arrow_alone_on_its_line_leaves_the_class_mark_on_its_own_block(): void {
    // Step: the end of the arrow has a ":::" mark.
    const moved = moveFirstArrowOfMarkedLineToBlockC("  B_A --> B_B:::red");
    // Step: the arrow ends at C, B keeps the color and C gets none.
    assert.deepEqual(moved, { arrows: ["B_A>B_C"], colorOfB: "red", colorOfC: null });
}
test("test_a_moved_arrow_alone_on_its_line_leaves_the_class_mark_on_its_own_block", test_a_moved_arrow_alone_on_its_line_leaves_the_class_mark_on_its_own_block);

function test_a_moved_arrow_on_a_chain_line_keeps_the_class_mark_of_a_block(): void {
    // Step: the middle block of a chain line has a ":::" mark.
    const moved = moveFirstArrowOfMarkedLineToBlockC("  B_A --> B_B:::red --> B_C");
    // Step: B keeps the color.
    assert.deepEqual(moved, { arrows: ["B_A>B_C", "B_B>B_C"], colorOfB: "red", colorOfC: null });
}
test("test_a_moved_arrow_on_a_chain_line_keeps_the_class_mark_of_a_block", test_a_moved_arrow_on_a_chain_line_keeps_the_class_mark_of_a_block);

test("test_buildSourceWithArrowAdded_puts_a_new_arrow_line_in_the_source",test_buildSourceWithArrowAdded_puts_a_new_arrow_line_in_the_source);
test("test_findArrowReplacedByLink_for_a_block_with_an_arrow_to_another_node_gives_that_arrow", test_findArrowReplacedByLink_for_a_block_with_an_arrow_to_another_node_gives_that_arrow);
test("test_findArrowReplacedByLink_to_the_node_a_block_already_points_to_replaces_no_arrow", test_findArrowReplacedByLink_to_the_node_a_block_already_points_to_replaces_no_arrow);
test("test_findArrowReplacedByLink_never_gives_an_arrow_for_a_decision", test_findArrowReplacedByLink_never_gives_an_arrow_for_a_decision);
test("test_isAlreadyLinked_is_true_for_two_nodes_with_an_arrow_between_them", test_isAlreadyLinked_is_true_for_two_nodes_with_an_arrow_between_them);
test("test_isAlreadyLinked_is_false_for_two_nodes_with_no_arrow_between_them", test_isAlreadyLinked_is_false_for_two_nodes_with_no_arrow_between_them);
test("test_buildSourceWithNodesLinked_from_a_block_with_an_arrow_moves_that_arrow_to_the_new_node", test_buildSourceWithNodesLinked_from_a_block_with_an_arrow_moves_that_arrow_to_the_new_node);
test("test_buildSourceWithNodesLinked_from_a_block_with_no_arrow_adds_an_arrow", test_buildSourceWithNodesLinked_from_a_block_with_no_arrow_adds_an_arrow);
test("test_buildSourceWithArrowMoved_changes_the_end_of_an_arrow_alone_on_its_line", test_buildSourceWithArrowMoved_changes_the_end_of_an_arrow_alone_on_its_line);
test("test_buildSourceWithArrowMoved_keeps_the_label_of_an_arrow_on_a_line_with_two_arrows", test_buildSourceWithArrowMoved_keeps_the_label_of_an_arrow_on_a_line_with_two_arrows);
