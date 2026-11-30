import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeLabelQuotes, getOneLineLabel } from "./editor-parse.ts";
import { getNodeTextFieldText } from "./block-text.ts";

test("test_a_typed_code_name_comes_back_into_the_node_text_field_as_typed", () => {
    // Each of these texts is also a code that the label uses for another character.
    const typedText = "#quot; #96; #35;";
    assert.equal(getNodeTextFieldText(encodeLabelQuotes(typedText)), typedText);
});
test("test_a_typed_backslash_and_n_comes_back_into_the_node_text_field_as_typed", () => {
    const typedText = "a\\nb #92;";
    assert.equal(getNodeTextFieldText(encodeLabelQuotes(typedText)), typedText);
});
test("test_a_backslash_and_n_of_an_old_label_is_still_a_line_break", () => {
    assert.equal(getNodeTextFieldText("a\\nb"), "a\nb");
});
test("test_a_one_line_list_shows_a_typed_backslash_and_n", () => {
    assert.equal(getOneLineLabel(encodeLabelQuotes("a\\nb")), "a\\nb");
});
test("test_a_typed_line_break_tag_comes_back_into_the_node_text_field_as_typed", () => {
    const typedText = "a<br/>b <BR> <br /> a < b #60;";
    assert.equal(getNodeTextFieldText(encodeLabelQuotes(typedText)), typedText);
});
test("test_a_typed_less_than_sign_that_starts_no_line_break_tag_is_stored_as_typed", () => {
    assert.equal(encodeLabelQuotes("a < b <brand>"), "a < b <brand>");
});
test("test_a_typed_number_sign_that_starts_no_label_code_is_stored_as_typed", () => {
    assert.equal(encodeLabelQuotes("a # b #fff; #1;"), "a # b #fff; #1;");
});
test("test_an_old_label_with_a_plain_number_sign_shows_the_same_text", () => {
    assert.equal(getNodeTextFieldText("color is #fff; # ok"), "color is #fff; # ok");
});
