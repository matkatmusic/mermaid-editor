import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editorGraphParse.ts";
import { buildBlockConvertedToLeadingSource } from "./sourceEditConvertToLeading.ts";

// Converts B_B in the diagram with these arrow lines and gives back the arrow lines.
function buildConvertedArrowLines(arrowLines: string[], declarationLines: string[] = []) {
    const declarations = ['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', ...declarationLines];
    const { graph, problems } = parseEditorGraph(["flowchart TD", ...declarations, ...arrowLines].join("\n"));
    assert.deepEqual(problems, []);
    const converted = buildBlockConvertedToLeadingSource(graph, "B_B");
    return converted.split("\n").slice(1 + declarations.length);
}

function test_a_chain_on_one_line_gives_two_arrows_into_the_child(): void {
    // Step: A leads to B and B leads to C, on one line.
    const lines = buildConvertedArrowLines(["  B_A --> B_B --> B_C"]);
    // Step: A and B each lead to C.
    assert.deepEqual(lines, ["  B_A --> B_C", "  B_B --> B_C"]);
}
test("test_a_chain_on_one_line_gives_two_arrows_into_the_child", test_a_chain_on_one_line_gives_two_arrows_into_the_child);

function test_a_chain_on_two_lines_moves_the_arrow_into_the_block(): void {
    // Step: the same chain, one arrow on each line.
    const lines = buildConvertedArrowLines(["  B_A --> B_B", "  B_B --> B_C"]);
    // Step: only the end of the first arrow changes.
    assert.deepEqual(lines, ["  B_A --> B_C", "  B_B --> B_C"]);
}
test("test_a_chain_on_two_lines_moves_the_arrow_into_the_block", test_a_chain_on_two_lines_moves_the_arrow_into_the_block);

function test_two_parents_on_separate_lines_both_move_to_the_child(): void {
    // Step: the first parent is in a chain line, which becomes two lines before the second arrow moves.
    const lines = buildConvertedArrowLines(["  B_A --> B_B --> B_C", "  B_D --> B_B"], ['  B_D["D"]']);
    // Step: both parents lead to C and each arrow keeps its place.
    assert.deepEqual(lines, ["  B_A --> B_C", "  B_B --> B_C", "  B_D --> B_C"]);
}
test("test_two_parents_on_separate_lines_both_move_to_the_child", test_two_parents_on_separate_lines_both_move_to_the_child);

function test_two_arrows_into_the_block_on_one_line_both_move(): void {
    // Step: one line holds both arrows into B, which the parser allows only with a loop.
    const lines = buildConvertedArrowLines(["  B_A --> B_B --> B_C --> B_B"]);
    // Step: both arrows end at C.
    assert.deepEqual(lines, ["  B_A --> B_C", "  B_B --> B_C", "  B_C --> B_C"]);
}
test("test_two_arrows_into_the_block_on_one_line_both_move", test_two_arrows_into_the_block_on_one_line_both_move);

function test_a_moved_arrow_keeps_its_label(): void {
    // Step: the arrow into B has a label.
    const lines = buildConvertedArrowLines(['  B_A -- "x" --> B_B', "  B_B --> B_C"]);
    // Step: the label is on the arrow into C.
    assert.deepEqual(lines, ['  B_A -- "x" --> B_C', "  B_B --> B_C"]);
}
test("test_a_moved_arrow_keeps_its_label", test_a_moved_arrow_keeps_its_label);

function test_a_class_mark_on_the_block_does_not_stop_the_move(): void {
    // Step: the arrow into B ends with a ":::" mark, as a user can type it.
    const lines = buildConvertedArrowLines(["  B_A --> B_B:::red", "  B_B --> B_C"], ["  classDef red fill:#f00"]);
    // Step: A leads to C and the color of B is on a class line.
    assert.deepEqual(lines, ["  B_A --> B_C", "  B_B --> B_C", "class B_B red"]);
}
test("test_a_class_mark_on_the_block_does_not_stop_the_move", test_a_class_mark_on_the_block_does_not_stop_the_move);

function test_the_arrow_of_a_choice_parent_moves_to_the_child(): void {
    // Step: a choice leads to B.
    const lines = buildConvertedArrowLines(["  Q_CHOICE_X --> B_B --> B_C"], ['  Q_CHOICE_X["Yes"]']);
    // Step: the choice leads to C.
    assert.deepEqual(lines, ["  Q_CHOICE_X --> B_C", "  B_B --> B_C"]);
}
test("test_the_arrow_of_a_choice_parent_moves_to_the_child", test_the_arrow_of_a_choice_parent_moves_to_the_child);
