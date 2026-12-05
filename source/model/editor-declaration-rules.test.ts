import { test } from "node:test";
import assert from "node:assert/strict";
import { getDeclarationRequirement, parseEditorToken, validateDeclaration } from "./editor-declaration-rules.ts";

function test_assert_a_hexagon_token_gives_a_hexagon_shape_and_a_trimmed_label() {
    assert.deepEqual(parseEditorToken('Q_A{{"Ready?"}}'), { id: "Q_A", shape: "hexagon", label: "Ready?" });
}

function test_assert_a_bracket_token_gives_a_rect_shape() {
    assert.deepEqual(parseEditorToken('B_A["Block"]'), { id: "B_A", shape: "rect", label: "Block" });
}

function test_assert_a_token_with_no_shape_gives_no_shape() {
    assert.equal(parseEditorToken("B_A").shape, null);
}

function test_assert_the_requirement_of_a_choice_id_names_the_bracket_shape() {
    assert.equal(getDeclarationRequirement("Q_CHOICE_1"), 'start with "Q_CHOICE" and use bracket shape []');
}

function test_assert_a_block_with_a_brace_shape_gives_a_problem() {
    const problems: string[] = [];
    validateDeclaration("B_A", "brace", 3, problems);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /^Line 3: id "B_A" is a static block/);
}

test("test_a_hexagon_token_gives_a_hexagon_shape_and_a_trimmed_label", test_assert_a_hexagon_token_gives_a_hexagon_shape_and_a_trimmed_label);
test("test_a_bracket_token_gives_a_rect_shape", test_assert_a_bracket_token_gives_a_rect_shape);
test("test_a_token_with_no_shape_gives_no_shape", test_assert_a_token_with_no_shape_gives_no_shape);
test("test_the_requirement_of_a_choice_id_names_the_bracket_shape", test_assert_the_requirement_of_a_choice_id_names_the_bracket_shape);
test("test_a_block_with_a_brace_shape_gives_a_problem", test_assert_a_block_with_a_brace_shape_gives_a_problem);
