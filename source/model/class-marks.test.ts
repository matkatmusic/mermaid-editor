import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLineWithoutClassMarks, listClassMarks } from "./class-marks.ts";

function test_assert_listing_marks_finds_the_node_and_class_name() {
    assert.deepEqual(listClassMarks('  B_A:::red --> B_B["x"]:::blue'), [
        { nodeId: 'B_A', className: 'red' },
        { nodeId: 'B_B', className: 'blue' },
    ]);
}

function test_assert_listing_marks_ignores_a_mark_inside_a_quote() {
    assert.deepEqual(listClassMarks('  B_A["a:::red"]'), []);
}

function test_assert_listing_marks_of_a_comment_line_is_empty() {
    assert.deepEqual(listClassMarks('%% B_A:::red'), []);
}

function test_assert_building_a_line_removes_only_the_chosen_mark() {
    const isBlockA = (nodeId: string) => nodeId === 'B_A';
    assert.equal(buildLineWithoutClassMarks('  B_A:::red --> B_B:::red', isBlockA), '  B_A --> B_B:::red');
}

function test_assert_building_a_line_keeps_the_block_text_of_a_removed_mark() {
    const isAnyBlock = () => true;
    assert.equal(buildLineWithoutClassMarks('  B_A["hi"]:::red', isAnyBlock), '  B_A["hi"]');
}

function test_assert_building_a_comment_line_changes_nothing() {
    const isAnyBlock = () => true;
    assert.equal(buildLineWithoutClassMarks('%% B_A:::red', isAnyBlock), '%% B_A:::red');
}

test("test_listing_marks_finds_the_node_and_class_name", test_assert_listing_marks_finds_the_node_and_class_name);
test("test_listing_marks_ignores_a_mark_inside_a_quote", test_assert_listing_marks_ignores_a_mark_inside_a_quote);
test("test_listing_marks_of_a_comment_line_is_empty", test_assert_listing_marks_of_a_comment_line_is_empty);
test("test_building_a_line_removes_only_the_chosen_mark", test_assert_building_a_line_removes_only_the_chosen_mark);
test("test_building_a_line_keeps_the_block_text_of_a_removed_mark", test_assert_building_a_line_keeps_the_block_text_of_a_removed_mark);
test("test_building_a_comment_line_changes_nothing", test_assert_building_a_comment_line_changes_nothing);
