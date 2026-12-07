import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree } from "@codemirror/language";
import { sourceHighlighting } from "./source-highlight.ts";

function listTokens(source: string): string[] {
    const state = EditorState.create({ doc: source, extensions: [sourceHighlighting] });
    const tree = ensureSyntaxTree(state, state.doc.length, 5000);
    if (tree === null)
        throw new Error("the syntax tree was not built in time");
    const cursor = tree.cursor();
    const tokens: string[] = [];
    let hasNode = cursor.next();
    while (hasNode) {
        const tokenText = state.sliceDoc(cursor.from, cursor.to);
        tokens.push(`${cursor.name}:${tokenText}`);
        hasNode = cursor.next();
    }
    return tokens;
}

function assertFlowchartDirectionWordsAreKeywords(): void {
    // Scenario: the first line of a diagram holds only keywords.  Step: the source "flowchart TD" is split into tokens.
    const tokens = listTokens("flowchart TD");
    // Step: both words are keywords.
    assert.deepEqual(tokens, ["keyword:flowchart", "keyword:TD"]);
}

function assertArrowBetweenTwoBlockNamesIsKeyword(): void {
    // Scenario: an arrow joins two block names.  Step: the source "A --> B" is split into tokens.
    const tokens = listTokens("A --> B");
    // Step: the names are variable names and the arrow is a keyword.
    assert.deepEqual(tokens, ["variableName:A", "keyword:-->", "variableName:B"]);
}

function assertTextInsideBracketsIsString(): void {
    // Scenario: block text sits inside square brackets.  Step: the source "A[hello world]" is split into tokens.
    const tokens = listTokens("A[hello world]");
    // Step: the name is a variable name and the text is a string. The brackets have no token.
    assert.deepEqual(tokens, ["variableName:A", "string:hello world"]);
}

function assertQuotedTextInsideBracketsIsString(): void {
    // Scenario: block text holds a quoted part that contains a closer.  Step: the source `A["a]b"]` is split into tokens.
    const tokens = listTokens('A["a]b"]');
    // Step: the quoted part is one string token.
    assert.deepEqual(tokens, ["variableName:A", 'string:"a]b"']);
}

function assertDoubleBracketsNeedDoubleClosers(): void {
    // Scenario: a block text starts with two openers.  Step: the source "A[[x]] --> B" is split into tokens.
    const tokens = listTokens("A[[x]] --> B");
    // Step: the text ends at the two closers, so the arrow is a keyword.
    assert.deepEqual(tokens, ["variableName:A", "string:x", "keyword:-->", "variableName:B"]);
}

function assertPercentLineIsComment(): void {
    // Scenario: a line that starts with two percent signs is a comment.
    // Step: the source "%% note" is split into tokens.
    const tokens = listTokens("%% note");
    // Step: the words are comment tokens.
    assert.deepEqual(tokens, ["comment:%% note"]);
}

function assertPropsMarkerInsideCommentIsKeyword(): void {
    // Scenario: a comment holds the props marker.  Step: the source "%% a ==props== b" is split into tokens.
    const tokens = listTokens("%% a ==props== b");
    // Step: the marker is a keyword. The words around it are comments.
    assert.deepEqual(tokens, ["comment:%% a ", "keyword:==props==", "comment:b"]);
}

function assertChoiceLabelBetweenBarsIsString(): void {
    // Scenario: an arrow has a label between two bars.  Step: the source "A -->|yes| B" is split into tokens.
    const tokens = listTokens("A -->|yes| B");
    // Step: the bars are keywords and the label is a string.
    assert.deepEqual(tokens, ["variableName:A", "keyword:-->|", "string:yes", "keyword:|", "variableName:B"]);
}

function assertClassStatementListsBlockNamesThenPlainRest(): void {
    // Scenario: the class statement names blocks, then gives a class name.
    // Step: the source "class A,B foo" is split into tokens.
    const tokens = listTokens("class A,B foo");
    // Step: the word class is a keyword.
    // The block names are one variable name token. The rest has no token.
    assert.deepEqual(tokens, ["keyword:class", "variableName:A,B"]);
}

function assertClassMarkerIsKeywordAndClassNameHasNoToken(): void {
    // Scenario: a block uses the triple colon class marker.  Step: the source "A:::cls" is split into tokens.
    const tokens = listTokens("A:::cls");
    // Step: the marker is a keyword. The class name has no token.
    assert.deepEqual(tokens, ["variableName:A", "keyword::::"]);
}

function assertLinkStyleRestOfLineHasNoToken(): void {
    // Scenario: the linkStyle statement keeps the rest of its line plain.
    // Step: the source "linkStyle 0 stroke:red" is split into tokens.
    const tokens = listTokens("linkStyle 0 stroke:red");
    // Step: only the first word has a token.
    assert.deepEqual(tokens, ["keyword:linkStyle"]);
}

function assertCommentStateEndsAtNextLine(): void {
    // Scenario: a comment line must not change the next line.
    // Step: the source has a comment line, then an arrow line.
    const tokens = listTokens("%% note\nA --> B");
    // Step: the second line is read as normal source.
    assert.deepEqual(tokens, ["comment:%% note", "variableName:A", "keyword:-->", "variableName:B"]);
}

test("test_flowchart_and_direction_words_are_keywords", assertFlowchartDirectionWordsAreKeywords);
test("test_arrow_between_two_block_names_is_a_keyword", assertArrowBetweenTwoBlockNamesIsKeyword);
test("test_text_inside_brackets_is_a_string", assertTextInsideBracketsIsString);
test("test_quoted_text_inside_brackets_is_one_string", assertQuotedTextInsideBracketsIsString);
test("test_double_brackets_need_double_closers", assertDoubleBracketsNeedDoubleClosers);
test("test_percent_line_is_a_comment", assertPercentLineIsComment);
test("test_props_marker_inside_comment_is_a_keyword", assertPropsMarkerInsideCommentIsKeyword);
test("test_choice_label_between_bars_is_a_string", assertChoiceLabelBetweenBarsIsString);
test("test_class_statement_lists_block_names_then_plain_rest", assertClassStatementListsBlockNamesThenPlainRest);
test("test_class_marker_is_a_keyword_and_class_name_has_no_token", assertClassMarkerIsKeywordAndClassNameHasNoToken);
test("test_link_style_rest_of_line_has_no_token", assertLinkStyleRestOfLineHasNoToken);
test("test_comment_state_ends_at_next_line", assertCommentStateEndsAtNextLine);
