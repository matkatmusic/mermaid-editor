import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editorGraphParse.ts";
import { buildSourceWithLinesReplaced } from "./sourceEditLinesReplaced.ts";
import { buildSourceWithSizeWrappers } from "./node-size.ts";
import { buildSourceWithNodeAlign, buildSourceWithoutNodeAlign, getNodeAlign, parseAlignLine } from "./node-align.ts";

function getBaseSource(): string {
    return ['flowchart TD', '  B_A["A"]', '  B_B["B"]', '  B_A --> B_B'].join('\n');
}

function getARightTopLine(): string {
    return '%% ==props==: {"blockId":"B_A","alignment":"top","justification":"right"}';
}

function getALeftBottomLine(): string {
    return '%% ==props==: {"blockId":"B_A","alignment":"bottom","justification":"left"}';
}

function getBLeftBottomLine(): string {
    return '%% ==props==: {"blockId":"B_B","alignment":"bottom","justification":"left"}';
}

function getBCenterBottomLine(): string {
    return '%% ==props==: {"blockId":"B_B","alignment":"bottom","justification":"center"}';
}

function assertParseAlignLineReadsTheIdThenJustificationThenAlignment(): void {
    // Scenario: field order is justification (left/center/right), then alignment (top/center/bottom).
    assert.deepEqual(parseAlignLine('%% ==align==: B_A left bottom'), { id: 'B_A', justification: 'left', alignment: 'bottom' });
}

test("test_parse_align_line_reads_the_id_then_justification_then_alignment", assertParseAlignLineReadsTheIdThenJustificationThenAlignment);

function assertParseAlignLineReadsAnIndentedLineWithTrailingSpaces(): void {
    assert.deepEqual(parseAlignLine('  %% ==align==: B_A right top  '), { id: 'B_A', justification: 'right', alignment: 'top' });
}

test("test_parse_align_line_reads_an_indented_line_with_trailing_spaces", assertParseAlignLineReadsAnIndentedLineWithTrailingSpaces);

function assertParseAlignLineReturnsNothingForOtherLinesAndSwappedFields(): void {
    assert.equal(parseAlignLine('%% ==align==: B_A top left'), null);
    assert.equal(parseAlignLine('%% ==align==: B_A left'), null);
    assert.equal(parseAlignLine('%% ==size==: B_A 352 154'), null);
    assert.equal(parseAlignLine('%% hello'), null);
}

test("test_parse_align_line_returns_nothing_for_other_lines_and_swapped_fields", assertParseAlignLineReturnsNothingForOtherLinesAndSwappedFields);

function assertGetNodeAlignReadsTheStoredLineOfTheNode(): void {
    const lines = `${getBaseSource()}\n${getARightTopLine()}\n${getBLeftBottomLine()}`.split('\n');
    assert.deepEqual(getNodeAlign(lines, 'B_B'), { id: 'B_B', justification: 'left', alignment: 'bottom' });
}

test("test_get_node_align_reads_the_stored_line_of_the_node", assertGetNodeAlignReadsTheStoredLineOfTheNode);

function assertGetNodeAlignReturnsCentreAndCentreWhenTheNodeHasNoLine(): void {
    assert.deepEqual(getNodeAlign(getBaseSource().split('\n'), 'B_A'), { id: 'B_A', justification: 'center', alignment: 'center' });
}

test("test_get_node_align_returns_centre_and_centre_when_the_node_has_no_line", assertGetNodeAlignReturnsCentreAndCentreWhenTheNodeHasNoLine);

// test("test_build_align_line_writes_the_format_the_parser_reads", () => {
//   assert.equal(buildAlignLine('B_A', 'left', 'bottom'), '%% ==align==: B_A left bottom');
// });

function assertBuildSourceWithNodeAlignAddsTheLineAboveTheDeclaration(): void {
    const expected = ['flowchart TD', `  ${getALeftBottomLine()}`, '  B_A["A"]', '  B_B["B"]', '  B_A --> B_B'].join('\n');
    assert.equal(buildSourceWithNodeAlign(getBaseSource(), 'B_A', 'left', 'bottom'), expected);
}

test("test_build_source_with_node_align_adds_the_line_above_the_declaration", assertBuildSourceWithNodeAlignAddsTheLineAboveTheDeclaration);

function assertBuildSourceWithNodeAlignReplacesTheLineOfTheSameNodeAndKeepsTheOthers(): void {
    const source = `${getBaseSource()}\n${getARightTopLine()}\n${getBCenterBottomLine()}`;
    const expected = ['flowchart TD', `  ${getALeftBottomLine()}`, '  B_A["A"]', '  B_B["B"]', '  B_A --> B_B', getBCenterBottomLine()].join('\n');
    assert.equal(buildSourceWithNodeAlign(source, 'B_A', 'left', 'bottom'), expected);
}

test("test_build_source_with_node_align_replaces_the_line_of_the_same_node_and_keeps_the_others", assertBuildSourceWithNodeAlignReplacesTheLineOfTheSameNodeAndKeepsTheOthers);

function assertBuildSourceWithNodeAlignRemovesTheLineWhenBothValuesAreCenter(): void {
    const source = `${getBaseSource()}\n${getARightTopLine()}\n${getBCenterBottomLine()}`;
    assert.equal(buildSourceWithNodeAlign(source, 'B_A', 'center', 'center'), `${getBaseSource()}\n${getBCenterBottomLine()}`);
}

test("test_build_source_with_node_align_removes_the_line_when_both_values_are_center", assertBuildSourceWithNodeAlignRemovesTheLineWhenBothValuesAreCenter);

function assertBuildSourceWithNodeAlignAddsNoLineWhenBothValuesAreCenterAndNoneIsStored(): void {
    assert.equal(buildSourceWithNodeAlign(getBaseSource(), 'B_A', 'center', 'center'), getBaseSource());
}

test("test_build_source_with_node_align_adds_no_line_when_both_values_are_center_and_none_is_stored", assertBuildSourceWithNodeAlignAddsNoLineWhenBothValuesAreCenterAndNoneIsStored);

function assertBuildSourceWithoutNodeAlignDropsOnlyTheLineOfThatNode(): void {
    const source = `${getBaseSource()}\n${getARightTopLine()}\n${getBCenterBottomLine()}`;
    assert.equal(buildSourceWithoutNodeAlign(source, 'B_A'), `${getBaseSource()}\n${getBCenterBottomLine()}`);
}

test("test_build_source_without_node_align_drops_only_the_line_of_that_node", assertBuildSourceWithoutNodeAlignDropsOnlyTheLineOfThatNode);

function assertRemovingANodeRemovesItsAlignLine(): void {
    const { graph } = parseEditorGraph(`${getBaseSource()}\n${getARightTopLine()}\n${getBCenterBottomLine()}`);
    const result = buildSourceWithLinesReplaced(graph, new Set([1, 3]), []);
    assert.equal(result, ['flowchart TD', '  B_B["B"]', getBCenterBottomLine()].join('\n'));
}

test("test_removing_a_node_removes_its_align_line", assertRemovingANodeRemovesItsAlignLine);

function assertANodeThatStaysKeepsItsAlignLineWhenALineOfItIsReplaced(): void {
    // Scenario: the declaration line of B_A is replaced and written again, so B_A stays and keeps its align line.
    const { graph } = parseEditorGraph(`${getBaseSource()}\n${getARightTopLine()}`);
    const result = buildSourceWithLinesReplaced(graph, new Set([1]), ['  B_A["A2"]']);
    assert.ok(result.split('\n').includes(getARightTopLine()), result);
}

test("test_a_node_that_stays_keeps_its_align_line_when_a_line_of_it_is_replaced", assertANodeThatStaysKeepsItsAlignLineWhenALineOfItIsReplaced);

function assertParseEditorGraphAcceptsAnAlignLineWithoutProblems(): void {
    const { problems } = parseEditorGraph(`${getBaseSource()}\n${getARightTopLine()}`);
    assert.deepEqual(problems, []);
}

test("test_parse_editor_graph_accepts_an_align_line_without_problems", assertParseEditorGraphAcceptsAnAlignLineWithoutProblems);

function assertAlignWrapperOfAnUnsizedBlockOnlySetsTheTextAlignment(): void {
    // Scenario: no size line, so no flex box and no minimum size.
    const source = `flowchart TD\n  B_A["Hello"]\n${getARightTopLine()}`;
    const expected = `flowchart TD\n  B_A["<div style='margin:-8px -12px;text-align:right'>Hello</div>"]\n${getARightTopLine()}`;
    assert.equal(buildSourceWithSizeWrappers(source), expected);
}

test("test_align_wrapper_of_an_unsized_block_only_sets_the_text_alignment", assertAlignWrapperOfAnUnsizedBlockOnlySetsTheTextAlignment);

function assertAlignWrapperOfAnUnsizedBlockThatIsCentreJustifiedOnlyGetsTheMargin(): void {
    const propsLine = '%% ==props==: {"blockId":"B_A","alignment":"bottom","justification":"center"}';
    const source = `flowchart TD\n  B_A["Hello"]\n${propsLine}`;
    const expected = `flowchart TD\n  B_A["<div style='margin:-8px -12px'>Hello</div>"]\n${propsLine}`;
    assert.equal(buildSourceWithSizeWrappers(source), expected);
}

test("test_align_wrapper_of_an_unsized_block_that_is_centre_justified_only_gets_the_margin", assertAlignWrapperOfAnUnsizedBlockThatIsCentreJustifiedOnlyGetsTheMargin);
