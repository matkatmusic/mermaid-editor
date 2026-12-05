import { test } from "node:test";
import assert from "node:assert/strict";
import { filterToFunctions, isFunctionLabel, parseRoutingGraph } from "./function-routing.ts";

const SAMPLE = [
    "flowchart TD",
    '  B_CALLER["caller(x: number)"]',
    '  B_WORK["do work"]',
    '  B_CALLEE["callee(y: string)"]',
    "  B_CALLER --> B_WORK",
    "  B_WORK --> B_CALLEE",
].join("\n");

test("test_isFunctionLabel_accepts_call_signature", () => {
    // A label shaped identifier(...) is a function definition.
    assert.equal(isFunctionLabel("caller(x: number)"), true);
});

test("test_isFunctionLabel_rejects_prose", () => {
    // A plain sentence is not a function definition.
    assert.equal(isFunctionLabel("do work"), false);
});

test("test_parseRoutingGraph_reads_header_line", () => {
    // The flowchart line becomes the header.
    assert.equal(parseRoutingGraph("flowchart LR\n  B_A[\"a\"]").header, "flowchart LR");
});

test("test_parseRoutingGraph_defaults_header_to_flowchart_td", () => {
    // Without a flowchart line the header is `flowchart TD`.
    assert.equal(parseRoutingGraph("  B_A[\"a\"]").header, "flowchart TD");
});

test("test_parseRoutingGraph_collects_edges_of_an_arrow_chain", () => {
    // A chain A --> B --> C makes two edges.
    assert.deepEqual(parseRoutingGraph("flowchart TD\n  B_A --> B_B --> B_C").edges, [["B_A", "B_B"], ["B_B", "B_C"]]);
});

test("test_parseRoutingGraph_skips_meta_lines", () => {
    // classDef, class, and comment lines make no node and no edge.
    const graph = parseRoutingGraph("flowchart TD\n  classDef x fill:#fff\n  class B_A x\n  %% note");
    assert.equal(graph.nodes.size, 0);
    assert.equal(graph.edges.length, 0);
});

test("test_parseRoutingGraph_keeps_first_declaration_of_a_node", () => {
    // A second declaration of the same id does not replace the first.
    const graph = parseRoutingGraph("flowchart TD\n  B_A[\"first\"]\n  B_A[\"second\"]");
    assert.equal(graph.nodes.get("B_A")!.label, "first");
});

test("test_parseRoutingGraph_marks_double_brace_decision_as_hexagon", () => {
    // A decision written with double braces is a hexagon.
    assert.equal(parseRoutingGraph('flowchart TD\n  Q_A{{"x"}}').nodes.get("Q_A")!.isHexagon, true);
});

test("test_parseRoutingGraph_reads_choice_kind", () => {
    // An id that starts with Q_CHOICE is a choice node.
    assert.equal(parseRoutingGraph('flowchart TD\n  Q_CHOICE_1_Y["Yes"]').nodes.get("Q_CHOICE_1_Y")!.kind, "choice");
});

test("test_filterToFunctions_reroutes_edges_between_function_nodes", () => {
    // The non-function node B_WORK drops out and the caller links straight to the callee.
    const expected = [
        "flowchart TD",
        '  B_CALLER["caller(x: number)"]',
        '  B_CALLEE["callee(y: string)"]',
        "  B_CALLER --> B_CALLEE",
    ].join("\n");
    assert.equal(filterToFunctions(SAMPLE), expected);
});

test("test_filterToFunctions_ends_a_route_at_an_arrow_to_a_subgraph", () => {
    // B_A leads to the subgraph and the subgraph leads to B_B: no arrow runs from B_A to B_B.
    const output = filterToFunctions('flowchart TD\n  B_A["a()"]\n  subgraph group\n    B_B["b()"]\n  end\n  B_A --> group\n  group --> B_B');
    assert.equal(output.includes("-->"), false);
});
