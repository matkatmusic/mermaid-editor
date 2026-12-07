import { expect, mock, test } from "bun:test";

function getFakeDomModule() {
    return { codeBox: { value: "" } };
}

async function importParseEdges() {
    mock.module("../app/dom.ts", getFakeDomModule);
    const diagramSourceModule = await import("./diagram-source.ts");
    return diagramSourceModule.parseEdges;
}

async function assertParseEdgesSplitsAChainIntoOneEdgePerArrow() {
    // Scenario: `a --> b --> c` is two edges.
    const parseEdges = await importParseEdges();
    expect(parseEdges("flowchart TD\n    a --> b --> c")).toEqual([["a", "b"], ["b", "c"]]);
}

async function assertParseEdgesSkipsCommentLines() {
    // Scenario: a `%%` line with an arrow gives no edge.
    const parseEdges = await importParseEdges();
    expect(parseEdges("%% a --> b\n    c --> d")).toEqual([["c", "d"]]);
}

async function assertParseEdgesSkipsLinesWithoutAnArrow() {
    // Scenario: a node declaration gives no edge.
    const parseEdges = await importParseEdges();
    expect(parseEdges("flowchart TD\n    a[\"A\"]")).toEqual([]);
}

async function assertParseEdgesReadsALabelArrowAsOneArrow() {
    // Scenario: `a -- yes --> b` is one edge a to b.
    const parseEdges = await importParseEdges();
    expect(parseEdges("a -- yes --> b")).toEqual([["a", "b"]]);
}

async function assertParseEdgesSkipsEdgesThatTouchASubgraphId() {
    // Scenario: an edge from or to a subgraph id is dropped.
    const parseEdges = await importParseEdges();
    const source = "subgraph group\n    x --> y\nend\ngroup --> z\nw --> group\nw --> z";
    expect(parseEdges(source)).toEqual([["x", "y"], ["w", "z"]]);
}

function main(): void {
    test("test_parseEdges_splits_a_chain_into_one_edge_per_arrow", assertParseEdgesSplitsAChainIntoOneEdgePerArrow);
    test("test_parseEdges_skips_comment_lines", assertParseEdgesSkipsCommentLines);
    test("test_parseEdges_skips_lines_without_an_arrow", assertParseEdgesSkipsLinesWithoutAnArrow);
    test("test_parseEdges_reads_a_label_arrow_as_one_arrow", assertParseEdgesReadsALabelArrowAsOneArrow);
    test("test_parseEdges_skips_edges_that_touch_a_subgraph_id", assertParseEdgesSkipsEdgesThatTouchASubgraphId);
}

if (import.meta.main) {
    main();
}
