import { test } from "node:test";
import assert from "node:assert/strict";
import { SearchQuery, search, setSearchQuery } from "@codemirror/search";
import { EditorState } from "@codemirror/state";
import { getFirstMatchOfChangedQuery } from "./source-find-match.ts";

function createState() {
    return EditorState.create({ doc: "one two\ntwo three", extensions: [search()] });
}

function assert_firstMatchOfNewFindTextIsReturned() {
    // Scenario: the find text changes from empty to "two". Step: the first match is the first "two".
    const startState = createState();
    const state = startState.update({ effects: setSearchQuery.of(new SearchQuery({ search: "two" })) }).state;
    const match = getFirstMatchOfChangedQuery(state, startState)!;
    assert.deepEqual([match.from, match.to], [4, 7]);
}

function assert_nullIsReturnedWhenFindTextIsTheSame() {
    // Scenario: an update leaves the find text as it was. Step: no match is returned.
    const startState = createState().update({ effects: setSearchQuery.of(new SearchQuery({ search: "two" })) }).state;
    const state = startState.update({ changes: { from: 0, insert: "x" } }).state;
    assert.equal(getFirstMatchOfChangedQuery(state, startState), null);
}

function assert_nullIsReturnedWhenNothingMatches() {
    // Scenario: the new find text is not in the text. Step: no match is returned.
    const startState = createState();
    const state = startState.update({ effects: setSearchQuery.of(new SearchQuery({ search: "zzz" })) }).state;
    assert.equal(getFirstMatchOfChangedQuery(state, startState), null);
}

function assert_nullIsReturnedForInvalidRegularExpression() {
    // Scenario: the new find text is a broken regular expression. Step: no match is returned.
    const startState = createState();
    const state = startState.update({ effects: setSearchQuery.of(new SearchQuery({ search: "(", regexp: true })) }).state;
    assert.equal(getFirstMatchOfChangedQuery(state, startState), null);
}

test("test_getFirstMatchOfChangedQuery_returns_the_first_match_of_a_new_find_text", assert_firstMatchOfNewFindTextIsReturned);
test("test_getFirstMatchOfChangedQuery_returns_null_when_the_find_text_is_the_same", assert_nullIsReturnedWhenFindTextIsTheSame);
test("test_getFirstMatchOfChangedQuery_returns_null_when_nothing_matches", assert_nullIsReturnedWhenNothingMatches);
test("test_getFirstMatchOfChangedQuery_returns_null_for_an_invalid_regular_expression", assert_nullIsReturnedForInvalidRegularExpression);
