import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRoutingGraph } from "./function-routing-parse.ts";

function assertParseRoutingGraphReadsHeaderLine(): void {
    // The flowchart line becomes the header.
    assert.equal(parseRoutingGraph("flowchart LR\n  B_A[\"a\"]").header, "flowchart LR");
}

function assertParseRoutingGraphDefaultsHeaderToFlowchartTd(): void {
    // Without a flowchart line the header is `flowchart TD`.
    assert.equal(parseRoutingGraph("  B_A[\"a\"]").header, "flowchart TD");
}

function assertParseRoutingGraphCollectsEdgesOfAnArrowChain(): void {
    // A chain A --> B --> C makes two edges.
    assert.deepEqual(parseRoutingGraph("flowchart TD\n  B_A --> B_B --> B_C").edges, [["B_A", "B_B"], ["B_B", "B_C"]]);
}

function assertParseRoutingGraphSkipsMetaLines(): void {
    // classDef, class, and comment lines make no node and no edge.
    const graph = parseRoutingGraph("flowchart TD\n  classDef x fill:#fff\n  class B_A x\n  %% note");
    assert.equal(graph.nodes.size, 0);
    assert.equal(graph.edges.length, 0);
}

function assertParseRoutingGraphKeepsFirstDeclarationOfANode(): void {
    // A second declaration of the same id does not replace the first.
    const graph = parseRoutingGraph("flowchart TD\n  B_A[\"first\"]\n  B_A[\"second\"]");
    assert.equal(graph.nodes.get("B_A")!.label, "first");
}

function assertParseRoutingGraphMarksDoubleBraceDecisionAsHexagon(): void {
    // A decision written with double braces is a hexagon.
    assert.equal(parseRoutingGraph('flowchart TD\n  Q_A{{"x"}}').nodes.get("Q_A")!.isHexagon, true);
}

function assertParseRoutingGraphReadsChoiceKind(): void {
    // An id that starts with Q_CHOICE is a choice node.
    assert.equal(parseRoutingGraph('flowchart TD\n  Q_CHOICE_1_Y["Yes"]').nodes.get("Q_CHOICE_1_Y")!.kind, "choice");
}

test("test_parseRoutingGraph_reads_header_line", assertParseRoutingGraphReadsHeaderLine);

test("test_parseRoutingGraph_defaults_header_to_flowchart_td", assertParseRoutingGraphDefaultsHeaderToFlowchartTd);

test("test_parseRoutingGraph_collects_edges_of_an_arrow_chain", assertParseRoutingGraphCollectsEdgesOfAnArrowChain);

test("test_parseRoutingGraph_skips_meta_lines", assertParseRoutingGraphSkipsMetaLines);

test("test_parseRoutingGraph_keeps_first_declaration_of_a_node", assertParseRoutingGraphKeepsFirstDeclarationOfANode);

test("test_parseRoutingGraph_marks_double_brace_decision_as_hexagon", assertParseRoutingGraphMarksDoubleBraceDecisionAsHexagon);

test("test_parseRoutingGraph_reads_choice_kind", assertParseRoutingGraphReadsChoiceKind);
