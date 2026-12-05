import { expect, mock, test } from "bun:test";

const fakeCodeBox = { value: "" };
mock.module("../app/dom.ts", () => ({ codeBox: fakeCodeBox }));

const { buildChunkSource, parseEdges } = await import("./diagram-source.ts");

test("test_parseEdges_splits_a_chain_into_one_edge_per_arrow", () => {
    // Scenario: `a --> b --> c` is two edges.
    expect(parseEdges("flowchart TD\n    a --> b --> c")).toEqual([["a", "b"], ["b", "c"]]);
});

test("test_parseEdges_skips_comment_lines", () => {
    // Scenario: a `%%` line with an arrow gives no edge.
    expect(parseEdges("%% a --> b\n    c --> d")).toEqual([["c", "d"]]);
});

test("test_parseEdges_skips_lines_without_an_arrow", () => {
    // Scenario: a node declaration gives no edge.
    expect(parseEdges("flowchart TD\n    a[\"A\"]")).toEqual([]);
});

test("test_parseEdges_reads_a_label_arrow_as_one_arrow", () => {
    // Scenario: `a -- yes --> b` is one edge a to b.
    expect(parseEdges("a -- yes --> b")).toEqual([["a", "b"]]);
});

test("test_parseEdges_skips_edges_that_touch_a_subgraph_id", () => {
    // Scenario: an edge from or to a subgraph id is dropped.
    const source = "subgraph group\n    x --> y\nend\ngroup --> z\nw --> group\nw --> z";
    expect(parseEdges(source)).toEqual([["x", "y"], ["w", "z"]]);
});

test("test_chunkSource_keeps_header_lines_and_shown_nodes", () => {
    // Scenario: the flowchart line, the classDef line and a shown node line stay. A hidden node line goes.
    fakeCodeBox.value = "flowchart TD\n    classDef c fill:#fff\n    a[\"A\"]\n    b[\"B\"]";
    expect(buildChunkSource(new Set(["a"]), [], [])).toBe("flowchart TD\nclassDef c fill:#fff\na[\"A\"]");
});

test("test_chunkSource_keeps_only_shown_non_sibling_ids_in_a_class_line", () => {
    // Scenario: a class line keeps the shown ids that are not siblings, and is dropped when none stay.
    fakeCodeBox.value = "class a,b,c warm\nclass c warm";
    expect(buildChunkSource(new Set(["a", "b"]), ["b"], [])).toBe("class a warm\nclassDef unchosen fill:#eee,stroke:#bbb,color:#999\nclass b unchosen");
});

test("test_chunkSource_draws_an_arrow_between_two_shown_nodes_solid", () => {
    // Scenario: both ends shown and neither a sibling gives a solid arrow.
    fakeCodeBox.value = "a --> b";
    expect(buildChunkSource(new Set(["a", "b"]), [], [["a", "b"]])).toBe("a --> b");
});

test("test_chunkSource_draws_an_arrow_to_a_hidden_node_dashed_with_a_stub", () => {
    // Scenario: a shown node pointing at a hidden node gives a dashed arrow, a blank stub and the stub class.
    fakeCodeBox.value = "a --> b";
    const expected = ["a -.-> b", "b[\" \"]", "classDef stub fill:transparent,stroke:transparent,color:transparent", "class b stub"].join("\n");
    expect(buildChunkSource(new Set(["a"]), [], [["a", "b"]])).toBe(expected);
});

test("test_chunkSource_drops_an_arrow_from_a_hidden_node_when_the_target_has_a_shown_predecessor", () => {
    // Scenario: h is hidden and b already has the shown predecessor a, so `h --> b` is dropped; `a --> b` stays.
    fakeCodeBox.value = "h --> b\na --> b";
    expect(buildChunkSource(new Set(["a", "b"]), [], [["h", "b"], ["a", "b"]])).toBe("a --> b");
});

test("test_chunkSource_draws_an_arrow_dashed_when_an_end_is_a_sibling", () => {
    // Scenario: a sibling end gives a dashed arrow, and the sibling gets the unchosen class.
    fakeCodeBox.value = "a --> b";
    const expected = ["a -.-> b", "classDef unchosen fill:#eee,stroke:#bbb,color:#999", "class b unchosen"].join("\n");
    expect(buildChunkSource(new Set(["a", "b"]), ["b"], [["a", "b"]])).toBe(expected);
});

test("test_chunkSource_splits_a_chain_into_one_arrow_per_pair", () => {
    // Scenario: `a --> b --> c` gives two arrows.
    fakeCodeBox.value = "a --> b --> c";
    expect(buildChunkSource(new Set(["a", "b", "c"]), [], [["a", "b"], ["b", "c"]])).toBe("a --> b\nb --> c");
});
