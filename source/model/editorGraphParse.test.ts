import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editorGraphParse.ts";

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

// Obsolete: a note links to a block by the id in its line, not by position.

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

function assertUndeclaredIdIsReported() {
    const { problems } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_A --> B_Missing');
    assert.deepEqual(problems, ['Line 3: id "B_Missing" must be declared on its own standalone line and start with "B_" and use bracket shape [].']);
}

test("test_parse_editor_graph_reports_an_undeclared_id", assertUndeclaredIdIsReported);

function getDecisionToBlockSource(arrowLine: string): string {
    return ['flowchart TD', '  B_A["a"]', '  Q_X{"x?"}', '  B_Y["y"]', arrowLine].join('\n');
}

function getOnlyProblemOfArrowLine(arrowLine: string): string {
    const { problems } = parseEditorGraph(getDecisionToBlockSource(arrowLine));
    assert.equal(problems.length, 1);
    return problems[0];
}

// The lines after "with:" are the text that the user pastes.
function getSnippetLines(problem: string): string[] {
    return problem.split('with:\n')[1].split('\n');
}

// Puts the snippet of the problem in place of the bad arrow line and parses the new text.
function parseWithSnippetInPlaceOfArrowLine(arrowLine: string) {
    const snippet = getSnippetLines(getOnlyProblemOfArrowLine(arrowLine)).join('\n');
    return parseEditorGraph(getDecisionToBlockSource(arrowLine).replace(arrowLine, () => snippet));
}

function listArrowTexts(edges: { from: string; to: string }[]): string[] {
    const arrowTexts: string[] = [];
    for (const edge of edges)
        arrowTexts.push(`${edge.from} --> ${edge.to}`);
    return arrowTexts;
}

function assertDecisionToBlockProblemNamesTheLineAndBothIds() {
    // Step: one arrow goes from a decision straight to a block.
    const problem = getOnlyProblemOfArrowLine('  Q_X --> B_Y');
    // Step: the one problem states the line, the broken rule and both ids.
    assert.ok(problem.startsWith('Line 5: rule violation: missing Choice block between a linked Decision block and Static block.\n'));
    assert.ok(problem.includes('A Q_CHOICE block is missing between Q_X and B_Y.'));
    assert.ok(problem.includes('Replace the arrow Q_X --> B_Y with:\n'));
}

function assertDecisionToBlockProblemHoldsTheThreeSnippetLines() {
    // Step: the pasted text is the new choice, the arrow to it and the arrow from it.
    const snippetLines = getSnippetLines(getOnlyProblemOfArrowLine('  Q_X --> B_Y'));
    assert.deepEqual(snippetLines, ['Q_CHOICE_X_Y_1[""]', 'Q_X --> Q_CHOICE_X_Y_1', 'Q_CHOICE_X_Y_1 --> B_Y']);
}

function assertSnippetRepairsTheDiagram() {
    // Step: the snippet replaces the bad arrow line.
    const { graph, problems } = parseWithSnippetInPlaceOfArrowLine('  Q_X --> B_Y');
    // Step: no problem is left, and the arrows go through the choice.
    assert.deepEqual(problems, []);
    assert.deepEqual(listArrowTexts(graph.allEdges), ['Q_X --> Q_CHOICE_X_Y_1', 'Q_CHOICE_X_Y_1 --> B_Y']);
}

function assertSnippetOfAChainLineKeepsTheOtherArrows() {
    // Step: the bad arrow is the second arrow of a chain line.
    const arrowLine = '  B_A -- "go" --> Q_X --> B_Y';
    const problem = getOnlyProblemOfArrowLine(arrowLine);
    assert.ok(problem.includes('Replace line 5 with:\n'));
    // Step: the new text has no problem and keeps the first arrow and its text.
    const { graph, problems } = parseWithSnippetInPlaceOfArrowLine(arrowLine);
    assert.deepEqual(problems, []);
    assert.deepEqual(listArrowTexts(graph.allEdges), ['B_A --> Q_X', 'Q_X --> Q_CHOICE_X_Y_1', 'Q_CHOICE_X_Y_1 --> B_Y']);
    assert.equal(graph.allEdges[0].label, 'go');
}

function assertSnippetGivesTheArrowTextToTheNewChoice() {
    // Step: the bad arrow has a text.
    const arrowLine = '  Q_X -- "No" --> B_Y';
    // Step: the text is on the new choice, and the two new arrows have no text.
    assert.deepEqual(getSnippetLines(getOnlyProblemOfArrowLine(arrowLine)), ['Q_CHOICE_X_Y_1["No"]', 'Q_X --> Q_CHOICE_X_Y_1', 'Q_CHOICE_X_Y_1 --> B_Y']);
    // Step: the pasted lines give a valid diagram.
    assert.deepEqual(parseWithSnippetInPlaceOfArrowLine(arrowLine).problems, []);
}

test("test_the_snippet_gives_the_arrow_text_to_the_new_choice", assertSnippetGivesTheArrowTextToTheNewChoice);

function assertDecisionToChoiceToBlockHasNoProblem() {
    // Step: a choice stands between the decision and the block, so the text is valid.
    const { problems } = parseEditorGraph(getDecisionToBlockSource('  Q_CHOICE_X_YES["yes"]\n  Q_X --> Q_CHOICE_X_YES --> B_Y'));
    assert.deepEqual(problems, []);
}

function assertDecisionToDecisionHasNoProblem() {
    // Step: a decision that follows a decision stays valid.
    const { problems } = parseEditorGraph(getDecisionToBlockSource('  Q_Z{"z?"}\n  Q_X --> Q_Z'));
    assert.deepEqual(problems, []);
}

test("test_parse_editor_graph_reports_a_decision_to_block_arrow_with_the_line_and_both_ids", assertDecisionToBlockProblemNamesTheLineAndBothIds);

test("test_the_decision_to_block_problem_holds_the_three_snippet_lines", assertDecisionToBlockProblemHoldsTheThreeSnippetLines);

test("test_the_snippet_of_the_decision_to_block_problem_repairs_the_diagram", assertSnippetRepairsTheDiagram);

test("test_the_snippet_for_a_chain_line_keeps_the_other_arrows", assertSnippetOfAChainLineKeepsTheOtherArrows);

test("test_parse_editor_graph_accepts_a_decision_to_choice_to_block", assertDecisionToChoiceToBlockHasNoProblem);

test("test_parse_editor_graph_accepts_a_decision_to_decision_arrow", assertDecisionToDecisionHasNoProblem);
