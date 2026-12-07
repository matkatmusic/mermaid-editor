import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editorGraphParse.ts";

function buildSourceWithSubgraph(subgraphLine: string): string {
    return `flowchart TD\n  B_Start["Start"]\n  ${subgraphLine}\n    B_One["One"]\n  end\n  B_End["End"]\n  B_Start --> group\n  group --> B_End\n  B_One --> B_End`;
}

function assertSubgraphLineAllowsArrowsToAndFromItsId(subgraphLine: string) {
    assert.deepEqual(parseEditorGraph(buildSourceWithSubgraph(subgraphLine)).problems, []);
}

test("test_an_arrow_to_or_from_a_subgraph_id_is_no_problem_for_the_line_subgraph group", assertSubgraphLineAllowsArrowsToAndFromItsId.bind(null, "subgraph group"));

test("test_an_arrow_to_or_from_a_subgraph_id_is_no_problem_for_the_line_subgraph group [The group]", assertSubgraphLineAllowsArrowsToAndFromItsId.bind(null, "subgraph group [The group]"));

test("test_an_arrow_to_or_from_a_subgraph_id_is_no_problem_for_the_line_subgraph group[The group]", assertSubgraphLineAllowsArrowsToAndFromItsId.bind(null, "subgraph group[The group]"));

function assertEdgesHoldOnlyArrowsBetweenBlocks() {
    const { graph } = parseEditorGraph(buildSourceWithSubgraph("subgraph group"));
    const edgeTexts: string[] = [];
    for (const edge of graph.edges) {
        edgeTexts.push(`${edge.from} ${edge.to}`);
    }
    assert.deepEqual(edgeTexts, ["B_One B_End"]);
}

function assertAllEdgesHoldEveryArrow() {
    const { graph } = parseEditorGraph(buildSourceWithSubgraph("subgraph group"));
    const edgeTexts: string[] = [];
    for (const edge of graph.allEdges) {
        edgeTexts.push(`${edge.from} ${edge.to}`);
    }
    assert.deepEqual(edgeTexts, ["B_Start group", "group B_End", "B_One B_End"]);
}

function assertSubgraphWithTwoArrowsOutIsNotABlockWithTwoExits() {
    const { problems } = parseEditorGraph(`${buildSourceWithSubgraph("subgraph group")}\n  group --> B_One`);
    assert.deepEqual(problems, []);
}

test("test_the_edges_of_the_graph_hold_only_the_arrows_between_blocks", assertEdgesHoldOnlyArrowsBetweenBlocks);

test("test_all_edges_of_the_graph_hold_every_arrow", assertAllEdgesHoldEveryArrow);

test("test_a_subgraph_with_two_arrows_out_is_no_block_with_two_exits", assertSubgraphWithTwoArrowsOutIsNotABlockWithTwoExits);
