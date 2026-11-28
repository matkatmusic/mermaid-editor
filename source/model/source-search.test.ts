import { test } from "node:test";
import assert from "node:assert/strict";

// import { findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from "./source-search.ts";
import { NotInDiagramReason, findNoBlockReason, findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from "./source-search.ts";
import { parseEditorGraph } from "./editor-graph-parse.ts";

// const SOURCE = 'flowchart TD\n    B_A["Start"] --> B_B["End"]';
const SOURCE = 'flowchart TD\n    B_A["Start"]\n    B_B["End"]';

function isEveryNodeDrawn() {
    return true;
}

test("test_find_source_matches_finds_every_occurrence_in_the_given_source_without_case", () => {
    assert.deepEqual(findSourceMatches('ab AB ab', 'Ab'), [{ start: 0, end: 2 }, { start: 3, end: 5 }, { start: 6, end: 8 }]);
});

test("test_find_source_matches_finds_nothing_for_an_empty_query", () => {
    assert.deepEqual(findSourceMatches(SOURCE, ''), []);
});

test("test_find_node_id_at_match_names_the_node_part_that_holds_the_match", () => {
    const { graph } = parseEditorGraph(SOURCE);
    const [match] = findSourceMatches(SOURCE, 'End');
    assert.equal(findNodeIdAtMatch(SOURCE, graph, match), 'B_B');
});

test("test_find_shown_match_index_skips_a_match_in_a_hidden_node", () => {
    const matches = findSourceMatches(SOURCE, 'B_');
    const isDrawn = (id: string) => id === 'B_B';
    assert.equal(findShownMatchIndex(SOURCE, matches, 0, 1, isDrawn), 1);
});

test("test_find_shown_match_index_wraps_a_backward_step_to_the_last_match", () => {
    const matches = findSourceMatches(SOURCE, 'B_');
    assert.equal(findShownMatchIndex(SOURCE, matches, -1, -1, isEveryNodeDrawn), 1);
});

test("test_find_shown_match_index_is_undefined_when_every_match_is_hidden", () => {
    const matches = findSourceMatches(SOURCE, 'B_');
    const isNoNodeDrawn = () => false;
    assert.equal(findShownMatchIndex(SOURCE, matches, 0, 1, isNoNodeDrawn), undefined);
});

// One line of each kind that names no block.
const NO_BLOCK_SOURCE = [
    'flowchart TD',
    '    %% commentword',
    '    subgraph groupword["Group"]',
    '    end',
    '    class B_A classword',
    '    classDef defword fill:#ffffff',
    '    style B_A fill:#styleword',
].join('\n');

function findReasonForWord(word: string) {
    const [match] = findSourceMatches(NO_BLOCK_SOURCE, word);
    return findNoBlockReason(NO_BLOCK_SOURCE, match);
}

test("test_find_no_block_reason_names_a_comment_line", () => {
    assert.equal(findReasonForWord('commentword'), NotInDiagramReason.Comment);
});

test("test_find_no_block_reason_names_a_class_line", () => {
    assert.equal(findReasonForWord('classword'), NotInDiagramReason.ClassLine);
});

test("test_find_no_block_reason_names_a_classDef_line_as_a_class_line", () => {
    assert.equal(findReasonForWord('defword'), NotInDiagramReason.ClassLine);
});

test("test_find_no_block_reason_names_a_style_line", () => {
    assert.equal(findReasonForWord('styleword'), NotInDiagramReason.StyleLine);
});

test("test_find_no_block_reason_names_a_subgraph_line", () => {
    assert.equal(findReasonForWord('groupword'), NotInDiagramReason.SubgraphLine);
});

test("test_find_no_block_reason_names_any_other_line_as_not_a_block", () => {
    assert.equal(findReasonForWord('flowchart'), NotInDiagramReason.NotABlock);
});
