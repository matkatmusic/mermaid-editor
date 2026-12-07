import { test } from "node:test";
import assert from "node:assert/strict";

import { parseSizeLine } from "./node-size-lines.ts";

function test_parse_size_line_reads_the_id_width_and_height(): void {
    // Scenario: one size line holds the node id, then the box width and height in px.
    assert.deepEqual(parseSizeLine('%% ==size==: B_A 352 154'), { id: 'B_A', width: 352, height: 154 });
}
test("test_parse_size_line_reads_the_id_width_and_height", test_parse_size_line_reads_the_id_width_and_height);

function test_parse_size_line_reads_an_indented_line_with_trailing_spaces(): void {
    assert.deepEqual(parseSizeLine('  %% ==size==: B_A 352 154  '), { id: 'B_A', width: 352, height: 154 });
}
test("test_parse_size_line_reads_an_indented_line_with_trailing_spaces", test_parse_size_line_reads_an_indented_line_with_trailing_spaces);

function test_parse_size_line_returns_nothing_for_other_comment_lines(): void {
    assert.equal(parseSizeLine('%% ==note==: B_A 352 154'), null);
    assert.equal(parseSizeLine('%% hello'), null);
    assert.equal(parseSizeLine('%% ==size==: B_A wide 154'), null);
}
test("test_parse_size_line_returns_nothing_for_other_comment_lines", test_parse_size_line_returns_nothing_for_other_comment_lines);
