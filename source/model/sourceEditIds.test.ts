import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editorGraphParse.ts";
import { buildChoiceId, findOutgoingDestination, getChoiceSuffixFromLabel, getNextEditorId, replaceDeclarationInLine } from "./sourceEditIds.ts";

function assertGetNextEditorIdReturnsTheFirstNumberWhenNoNodeUsesThePrefix() {
    const { graph } = parseEditorGraph('flowchart TD\n  B_A["A"]');
    assert.equal(getNextEditorId("B", graph), "B_1");
}
test("test_getNextEditorId_returns_the_first_number_when_no_node_uses_the_prefix", assertGetNextEditorIdReturnsTheFirstNumberWhenNoNodeUsesThePrefix);

function assertGetNextEditorIdSkipsNumbersThatAreTaken() {
    const { graph } = parseEditorGraph('flowchart TD\n  B_1["A"]\n  B_2["B"]');
    assert.equal(getNextEditorId("B", graph), "B_3");
}
test("test_getNextEditorId_skips_numbers_that_are_taken", assertGetNextEditorIdSkipsNumbersThatAreTaken);

function assertBuildChoiceIdStripsTheQuestionPrefix() {
    assert.equal(buildChoiceId("Q_FOO", "YES"), "Q_CHOICE_FOO_YES");
}
test("test_buildChoiceId_strips_the_question_prefix", assertBuildChoiceIdStripsTheQuestionPrefix);

function assertBuildChoiceIdKeepsAnIdThatHasNoQuestionPrefix() {
    assert.equal(buildChoiceId("FOO", "YES"), "Q_CHOICE_FOO_YES");
}
test("test_buildChoiceId_keeps_an_id_that_has_no_question_prefix", assertBuildChoiceIdKeepsAnIdThatHasNoQuestionPrefix);

function assertGetChoiceSuffixFromLabelUppercasesAndJoinsWordsWithUnderscores() {
    assert.equal(getChoiceSuffixFromLabel("  Say it, now! "), "SAY_IT_NOW");
}
test("test_getChoiceSuffixFromLabel_uppercases_and_joins_words_with_underscores", assertGetChoiceSuffixFromLabelUppercasesAndJoinsWordsWithUnderscores);

function assertGetChoiceSuffixFromLabelReturnsChoiceWhenTheLabelHasNoLettersOrDigits() {
    assert.equal(getChoiceSuffixFromLabel(" -- "), "CHOICE");
}
test("test_getChoiceSuffixFromLabel_returns_CHOICE_when_the_label_has_no_letters_or_digits", assertGetChoiceSuffixFromLabelReturnsChoiceWhenTheLabelHasNoLettersOrDigits);

function assertReplaceDeclarationInLineReplacesASquareBracketLabel() {
    assert.equal(replaceDeclarationInLine('  B_A["Old"]', "B_A", 'B_A["New"]'), '  B_A["New"]');
}
test("test_replaceDeclarationInLine_replaces_a_square_bracket_label", assertReplaceDeclarationInLineReplacesASquareBracketLabel);

function assertReplaceDeclarationInLineReplacesAQuotedLabelThatHoldsAClosingBracket() {
    assert.equal(replaceDeclarationInLine('  B_A["a]b"]', "B_A", 'B_A["New"]'), '  B_A["New"]');
}
test("test_replaceDeclarationInLine_replaces_a_quoted_label_that_holds_a_closing_bracket", assertReplaceDeclarationInLineReplacesAQuotedLabelThatHoldsAClosingBracket);

function assertReplaceDeclarationInLineReplacesADiamondLabel() {
    assert.equal(replaceDeclarationInLine('  Q_X{"Old?"}', "Q_X", 'Q_X{{"New?"}}'), '  Q_X{{"New?"}}');
}
test("test_replaceDeclarationInLine_replaces_a_diamond_label", assertReplaceDeclarationInLineReplacesADiamondLabel);

function assertReplaceDeclarationInLineReplacesAHexagonLabel() {
    assert.equal(replaceDeclarationInLine('  Q_X{{"Old?"}}', "Q_X", 'Q_X{"New?"}'), '  Q_X{"New?"}');
}
test("test_replaceDeclarationInLine_replaces_a_hexagon_label", assertReplaceDeclarationInLineReplacesAHexagonLabel);

function assertReplaceDeclarationInLineEscapesRegexCharactersInTheId() {
    assert.equal(replaceDeclarationInLine('  B.A["Old"]', "B.A", 'B.A["New"]'), '  B.A["New"]');
}
test("test_replaceDeclarationInLine_escapes_regex_characters_in_the_id", assertReplaceDeclarationInLineEscapesRegexCharactersInTheId);

function assertFindOutgoingDestinationReturnsTheTargetOfTheFirstArrowFromTheId() {
    const { graph } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_A --> B_C');
    assert.equal(findOutgoingDestination("B_A", graph), "B_B");
}
test("test_findOutgoingDestination_returns_the_target_of_the_first_arrow_from_the_id", assertFindOutgoingDestinationReturnsTheTargetOfTheFirstArrowFromTheId);

function assertFindOutgoingDestinationReturnsUndefinedWhenNoArrowLeavesTheId() {
    const { graph } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B');
    assert.equal(findOutgoingDestination("B_B", graph), undefined);
}
test("test_findOutgoingDestination_returns_undefined_when_no_arrow_leaves_the_id", assertFindOutgoingDestinationReturnsUndefinedWhenNoArrowLeavesTheId);
