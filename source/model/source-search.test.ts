import { test } from "node:test";
import assert from "node:assert/strict";

// import { findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from "./source-search.ts";
import { NotInDiagramReason, findNoBlockReason, findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from "./source-search.ts";
import { parseEditorGraph } from "./editor-graph-parse.ts";

// const SOURCE = 'flowchart TD\n    B_A["Start"] --> B_B["End"]';
function getSource() {
    return 'flowchart TD\n    B_A["Start"]\n    B_B["End"]';
}

function isEveryNodeDrawn() {
    return true;
}

function isOnlyNodeBDrawn(id: string) {
    return id === 'B_B';
}

function isNoNodeDrawn() {
    return false;
}

function test_find_source_matches_finds_every_occurrence_in_the_given_source_without_case() {
    assert.deepEqual(findSourceMatches('ab AB ab', 'Ab'), [{ start: 0, end: 2 }, { start: 3, end: 5 }, { start: 6, end: 8 }]);
}
test("test_find_source_matches_finds_every_occurrence_in_the_given_source_without_case", test_find_source_matches_finds_every_occurrence_in_the_given_source_without_case);

function test_find_source_matches_finds_nothing_for_an_empty_query() {
    assert.deepEqual(findSourceMatches(getSource(), ''), []);
}
test("test_find_source_matches_finds_nothing_for_an_empty_query", test_find_source_matches_finds_nothing_for_an_empty_query);

function test_find_node_id_at_match_names_the_node_part_that_holds_the_match() {
    const source = getSource();
    const { graph } = parseEditorGraph(source);
    const [match] = findSourceMatches(source, 'End');
    assert.equal(findNodeIdAtMatch(source, graph, match), 'B_B');
}
test("test_find_node_id_at_match_names_the_node_part_that_holds_the_match", test_find_node_id_at_match_names_the_node_part_that_holds_the_match);

function test_find_shown_match_index_skips_a_match_in_a_hidden_node() {
    const source = getSource();
    const matches = findSourceMatches(source, 'B_');
    assert.equal(findShownMatchIndex(source, matches, 0, 1, isOnlyNodeBDrawn), 1);
}
test("test_find_shown_match_index_skips_a_match_in_a_hidden_node", test_find_shown_match_index_skips_a_match_in_a_hidden_node);

function test_find_shown_match_index_wraps_a_backward_step_to_the_last_match() {
    const source = getSource();
    const matches = findSourceMatches(source, 'B_');
    assert.equal(findShownMatchIndex(source, matches, -1, -1, isEveryNodeDrawn), 1);
}
test("test_find_shown_match_index_wraps_a_backward_step_to_the_last_match", test_find_shown_match_index_wraps_a_backward_step_to_the_last_match);

function test_find_shown_match_index_is_undefined_when_every_match_is_hidden() {
    const source = getSource();
    const matches = findSourceMatches(source, 'B_');
    assert.equal(findShownMatchIndex(source, matches, 0, 1, isNoNodeDrawn), undefined);
}
test("test_find_shown_match_index_is_undefined_when_every_match_is_hidden", test_find_shown_match_index_is_undefined_when_every_match_is_hidden);

// One line of each kind that names no block.
function getNoBlockSource() {
    return [
        'flowchart TD',
        '    %% commentword',
        '    subgraph groupword["Group"]',
        '    end',
        '    class B_A classword',
        '    classDef defword fill:#ffffff',
        '    style B_A fill:#styleword',
    ].join('\n');
}

function findReasonForWord(word: string) {
    const noBlockSource = getNoBlockSource();
    const [match] = findSourceMatches(noBlockSource, word);
    return findNoBlockReason(noBlockSource, match);
}

function test_find_no_block_reason_names_a_comment_line() {
    assert.equal(findReasonForWord('commentword'), NotInDiagramReason.Comment);
}
test("test_find_no_block_reason_names_a_comment_line", test_find_no_block_reason_names_a_comment_line);

function test_find_no_block_reason_names_a_class_line() {
    assert.equal(findReasonForWord('classword'), NotInDiagramReason.ClassLine);
}
test("test_find_no_block_reason_names_a_class_line", test_find_no_block_reason_names_a_class_line);

function test_find_no_block_reason_names_a_classDef_line_as_a_class_line() {
    assert.equal(findReasonForWord('defword'), NotInDiagramReason.ClassLine);
}
test("test_find_no_block_reason_names_a_classDef_line_as_a_class_line", test_find_no_block_reason_names_a_classDef_line_as_a_class_line);

function test_find_no_block_reason_names_a_style_line() {
    assert.equal(findReasonForWord('styleword'), NotInDiagramReason.StyleLine);
}
test("test_find_no_block_reason_names_a_style_line", test_find_no_block_reason_names_a_style_line);

function test_find_no_block_reason_names_a_subgraph_line() {
    assert.equal(findReasonForWord('groupword'), NotInDiagramReason.SubgraphLine);
}
test("test_find_no_block_reason_names_a_subgraph_line", test_find_no_block_reason_names_a_subgraph_line);

function test_find_no_block_reason_names_any_other_line_as_not_a_block() {
    assert.equal(findReasonForWord('flowchart'), NotInDiagramReason.NotABlock);
}
test("test_find_no_block_reason_names_any_other_line_as_not_a_block", test_find_no_block_reason_names_any_other_line_as_not_a_block);
