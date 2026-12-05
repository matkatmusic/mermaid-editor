import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editor-graph-parse.ts";

function getCompliantSource(): string {
    return [
        "flowchart TD",
        '  B_Start["Start"]',
        '  Q_Q1{"Ready?"}',
        '  Q_CHOICE_1["Yes"]',
        "  B_Start --> Q_Q1",
        "  Q_Q1 --> Q_CHOICE_1",
    ].join("\n");
}

function buildSourceWithSubgraph(subgraphLine: string): string {
    return `flowchart TD\n  B_Start["Start"]\n  ${subgraphLine}\n    B_One["One"]\n  end\n  B_End["End"]\n  B_Start --> group\n  group --> B_End\n  B_One --> B_End`;
}

function assertCompliantSourceHasNoProblems() {
    const { graph, problems } = parseEditorGraph(getCompliantSource());
    assert.deepEqual(problems, []);
    assert.equal(graph.nodes.size, 3);
    assert.equal(graph.edges.length, 2);
    assert.equal(graph.nodes.get("Q_CHOICE_1")!.kind, "choice");
}

function assertClassMarkAndClassLineOfOtherNameAreReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_A:::red\n  class B_A blue');
    assert.deepEqual(problems, ['Line 4: block "B_A" has two color names: "red" and "blue". A block can have only one.']);
}

function assertTwoClassLinesOfTwoNamesAreReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  class B_A red\n  %% class B_A green\n  class B_A blue');
    assert.deepEqual(problems, ['Line 5: block "B_A" has two color names: "red" and "blue". A block can have only one.']);
}

function assertOneColorNameStatedTwoTimesIsAccepted() {
    assert.deepEqual(parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_A:::red\n  class B_A red\n  class B_A red').problems, []);
}

function assertWrongPrefixIsReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  X_Bad["Bad"]');
    assert.deepEqual(problems, ['Line 2: id "X_Bad" has a non-compliant prefix; it must use "Q_" with diamond shape {} or hexagon shape {{}} for a decision, "Q_CHOICE" with bracket shape [] for a choice, or "B_" with bracket shape [] for a static block.']);
}

function assertWrongShapeIsReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  Q_Q1["Ready?"]');
    assert.deepEqual(problems, ['Line 2: id "Q_Q1" is a decision and must use diamond shape {} or hexagon shape {{}} (for example, Q_Q1{{"Decision"}}).']);
}

function assertInlineDeclarationOnEdgeIsReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_A --> B_B["B"]');
    assert.ok(problems.includes('Line 3: id "B_B" is declared inline on an edge; node declarations must be on their own standalone lines.'));
}

function assertBlockLeadingToTwoNodesIsReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_A --> B_C');
    assert.deepEqual(problems, ['Line 5: block "B_A" leads to 2 nodes (B_B, B_C); a block must lead to one node, so the phone view can follow one question at a time.']);
}

test("test_parse_editor_graph_reports_no_problems_for_a_compliant_source", assertCompliantSourceHasNoProblems);

test("test_parse_editor_graph_reports_a_block_with_a_class_mark_and_a_class_line_of_another_name", assertClassMarkAndClassLineOfOtherNameAreReported);

test("test_parse_editor_graph_reports_a_block_with_two_class_lines_of_two_names", assertTwoClassLinesOfTwoNamesAreReported);

test("test_parse_editor_graph_accepts_one_color_name_stated_two_times", assertOneColorNameStatedTwoTimesIsAccepted);

test("test_parse_editor_graph_reports_a_wrong_prefix", assertWrongPrefixIsReported);

test("test_parse_editor_graph_reports_a_wrong_shape", assertWrongShapeIsReported);

test("test_parse_editor_graph_reports_an_inline_declaration_on_an_edge", assertInlineDeclarationOnEdgeIsReported);

test("test_parse_editor_graph_reports_a_block_that_leads_to_more_than_one_node", assertBlockLeadingToTwoNodesIsReported);

// Obsolete: a note is now linked to a block by the id in the note line, not by its position.
// test("test_parse_editor_graph_reads_the_note_lines_above_a_declaration", () => {
//   const source = 'flowchart TD\n  %% ==note==: a\n  %% ==note==: b\n  B_A["A"]\n  %% hi\n  B_B["B"]';
//   const { graph } = parseEditorGraph(source);
//   assert.equal(graph.nodes.get("B_A")!.note, "a\nb");
//   assert.equal(graph.nodes.get("B_B")!.note, "");
// });

function assertPropsLineIsReadAnywhereInTheFile() {
    const source = 'flowchart TD\n  %% ==props==: {"blockId":"B_B","note":"for b"}\n  B_A["A"]\n  B_B["B"]\n  %% ==props==: {"blockId":"B_A","width":240,"height":80,"note":"a"}';
    const { graph, problems } = parseEditorGraph(source);
    assert.deepEqual(problems, []);
    assert.equal(graph.nodes.get("B_A")!.note, "a");
    assert.deepEqual(graph.nodes.get("B_A")!.size, { width: 240, height: 80 });
    assert.equal(graph.nodes.get("B_B")!.note, "for b");
}

function assertPropsLineForUndeclaredBlockIsReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  %% ==props==: {"blockId":"B_GONE","note":"a"}');
    assert.deepEqual(problems, ['Line 3: the props line names "B_GONE", which is not declared.']);
}

function assertTwoPropsLinesForOneBlockAreReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  %% ==props==: {"blockId":"B_A","note":"a"}\n  %% ==props==: {"blockId":"B_A","note":"b"}');
    assert.deepEqual(problems, ['Line 4: "B_A" has two props lines; keep one.']);
}

function assertMultiLineBlockDefinitionIsTheOnlyProblem() {
    // The label of B_LONG has a line break, so its definition ends on a later line.
    const source = 'flowchart TD\n  B_A["a"]\n  B_LONG["first\nsecond"]\n  B_A --> B_LONG';
    const { problems } = parseEditorGraph(source);
    assert.deepEqual(problems, ['Line 3: the definition of "B_LONG" must start and end on one line. Its text has a line break.']);
}

function assertMultiLineDecisionDefinitionIsReported() {
    const source = 'flowchart TD\n  Q_ASK{"first\nsecond"}';
    const { problems } = parseEditorGraph(source);
    assert.deepEqual(problems, ['Line 2: the definition of "Q_ASK" must start and end on one line. Its text has a line break.']);
}

test("test_parse_editor_graph_reads_the_props_line_that_names_a_block_anywhere_in_the_file", assertPropsLineIsReadAnywhereInTheFile);

test("test_parse_editor_graph_reports_a_props_line_for_an_undeclared_block", assertPropsLineForUndeclaredBlockIsReported);

test("test_parse_editor_graph_reports_two_props_lines_for_one_block", assertTwoPropsLinesForOneBlockAreReported);

test("test_parse_editor_graph_reports_a_definition_that_spans_more_than_one_line_and_nothing_else", assertMultiLineBlockDefinitionIsTheOnlyProblem);

test("test_parse_editor_graph_reports_a_decision_definition_that_spans_more_than_one_line", assertMultiLineDecisionDefinitionIsReported);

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

function assertUndeclaredIdIsReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_A --> B_Missing');
    assert.deepEqual(problems, ['Line 3: id "B_Missing" must be declared on its own standalone line and start with "B_" and use bracket shape [].']);
}

test("test_the_edges_of_the_graph_hold_only_the_arrows_between_blocks", assertEdgesHoldOnlyArrowsBetweenBlocks);

test("test_all_edges_of_the_graph_hold_every_arrow", assertAllEdgesHoldEveryArrow);

test("test_a_subgraph_with_two_arrows_out_is_no_block_with_two_exits", assertSubgraphWithTwoArrowsOutIsNotABlockWithTwoExits);

test("test_parse_editor_graph_reports_an_undeclared_id", assertUndeclaredIdIsReported);
