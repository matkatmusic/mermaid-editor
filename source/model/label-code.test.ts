import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithCodeTags, buildSourceWithEmptyTextsNamed, buildSourceWithSpareSemicolons } from "./label-code.ts";

function assertEmptyBlockTextGetsTheBlockName() {
    assert.equal(buildSourceWithEmptyTextsNamed('    a[""]'), '    a["a"]');
}
test("test_an_empty_block_text_gets_the_block_name", assertEmptyBlockTextGetsTheBlockName);

function assertBacktickSpanBecomesCodeTag() {
    assert.equal(buildSourceWithCodeTags('a["x `y` z"]'), 'a["x <code>y</code> z"]');
}
test("test_a_backtick_span_becomes_a_code_tag", assertBacktickSpanBecomesCodeTag);

function assertFencedBlockBecomesFixedWidthCodeTag() {
    const source = 'a["```<br/>x`y<br/>z<br/>```"]';
    const expected = `a["<code style='display:block;text-align:left;white-space:pre'>x#96;y<br/>z</code>"]`;
    assert.equal(buildSourceWithCodeTags(source), expected);
}
test("test_a_fenced_block_becomes_a_fixed_width_code_tag", assertFencedBlockBecomesFixedWidthCodeTag);

function assertLessThanAmpersandAndGreaterThanAreCoded() {
    assert.equal(buildSourceWithCodeTags('a["1 < 2 & 3 > 2"]'), 'a["1 #lt; 2 #amp; 3 #gt; 2"]');
}
test("test_less_than_ampersand_and_greater_than_are_coded", assertLessThanAmpersandAndGreaterThanAreCoded);

function assertLineBreakTagStaysATag() {
    assert.equal(buildSourceWithCodeTags('a["x<br/>y"]'), 'a["x<br/>y"]');
}
test("test_a_line_break_tag_stays_a_tag", assertLineBreakTagStaysATag);

function assertTypedNumberSignCodeIsDrawnAsTyped() {
    assert.equal(buildSourceWithCodeTags('a["#abc;"]'), 'a["#35;abc;"]');
}
test("test_a_typed_number_sign_code_is_drawn_as_typed", assertTypedNumberSignCodeIsDrawnAsTyped);

function assertCommentAndClickLinesStayAsTheyAre() {
    const source = '%% {"a":"`x`"}\nclick a "http://x/`y`"';
    assert.equal(buildSourceWithCodeTags(source), source);
}
test("test_a_comment_line_and_a_click_line_stay_as_they_are", assertCommentAndClickLinesStayAsTheyAre);

function assertSpareSemicolonAddedToLabelLine() {
    assert.equal(buildSourceWithSpareSemicolons('a["x classDef y:#abc;"]'), 'a["x classDef y:#abc;;"]');
}
test("test_a_label_line_with_class_def_gets_a_spare_semicolon", assertSpareSemicolonAddedToLabelLine);

function assertClassDefLineGetsNoSpareSemicolon() {
    const source = 'classDef x fill:#abc;';
    assert.equal(buildSourceWithSpareSemicolons(source), source);
}
test("test_a_class_def_line_gets_no_spare_semicolon", assertClassDefLineGetsNoSpareSemicolon);
