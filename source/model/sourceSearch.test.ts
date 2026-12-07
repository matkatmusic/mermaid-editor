import { test } from "node:test";
import assert from "node:assert/strict";

// import { findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from "./sourceSearch.ts";
import { findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from "./sourceSearch.ts";
import { parseEditorGraph } from "./editorGraphParse.ts";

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
