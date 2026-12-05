import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithClassLinesForClassMarks } from "./class-mark-conversion.ts";

function assertClassMarkOnArrowEndBecomesClassLine() {
    assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::red --> B_B'), '  B_A --> B_B\nclass B_A red');
}
test("test_a_class_mark_on_an_arrow_end_becomes_a_class_line", assertClassMarkOnArrowEndBecomesClassLine);

function assertTwoClassMarksWithOneNameBecomeOneClassLine() {
    assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::my.class-.->B_B:::my.class'), '  B_A-.->B_B\nclass B_A,B_B my.class');
}
test("test_two_class_marks_with_one_name_become_one_class_line", assertTwoClassMarksWithOneNameBecomeOneClassLine);

function assertClassMarkOnOwnLineAndAfterBlockTextBecomesClassLine() {
    const source = '  B_A["a"]:::red\n  Q_B{{"b"}}\n  Q_B:::blue';
    assert.equal(buildSourceWithClassLinesForClassMarks(source), '  B_A["a"]\n  Q_B{{"b"}}\n  Q_B\nclass B_A red\nclass Q_B blue');
}
test("test_a_class_mark_on_its_own_line_and_after_a_block_text_becomes_a_class_line", assertClassMarkOnOwnLineAndAfterBlockTextBecomesClassLine);

function assertThreeColonsInTextOrCommentAreNotClassMark() {
    const source = '  B_A["x:::red"]\n  B_B[y:::red]\n  B_A -->|z:::red| B_B\n  %% B_A:::red';
    assert.equal(buildSourceWithClassLinesForClassMarks(source), source);
}
test("test_three_colons_in_a_text_or_a_comment_are_not_a_class_mark", assertThreeColonsInTextOrCommentAreNotClassMark);

// The user ruled that a block with two color names gives an error, so no name wins.
// test("test_a_class_line_wins_over_a_class_mark_of_the_same_block", () => {
//     assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::red\n  class B_A blue'), '  B_A\n  class B_A blue');
// });

function assertBlockWithTwoColorNamesKeepsItsClassMarks() {
    for (const source of ['  B_A:::red\n  class B_A blue', '  B_A:::red --> B_B\n  B_A:::blue'])
        assert.equal(buildSourceWithClassLinesForClassMarks(source), source);
}
test("test_a_block_with_two_color_names_keeps_its_class_marks", assertBlockWithTwoColorNamesKeepsItsClassMarks);

function assertClassMarkWithNameOfClassLineIsRemoved() {
    assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::red\n  class B_A red'), '  B_A\n  class B_A red');
}
test("test_a_class_mark_with_the_name_of_the_class_line_is_removed", assertClassMarkWithNameOfClassLineIsRemoved);
