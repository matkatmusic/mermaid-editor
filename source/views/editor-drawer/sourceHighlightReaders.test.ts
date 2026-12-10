import { test } from "node:test";
import assert from "node:assert/strict";
import { createHighlightState, readWordToken } from "./sourceHighlightReaders.ts";

function assertClassWordExpectsBlockNameListNext(): void {
    // Scenario: the word "class" starts a statement that lists block names.  Step: the word is read.
    const state = createHighlightState();
    const token = readWordToken("class", state);
    // Step: the word is a keyword and a block name list comes next.
    assert.equal(token, "keyword");
    assert.equal(state.isBlockNameListNext, true);
}

function assertOtherWordIsVariableName(): void {
    // Scenario: a word that is not a keyword names a block.  Step: the word "B_A" is read.
    const state = createHighlightState();
    const token = readWordToken("B_A", state);
    // Step: the word is a variable name and the state does not change.
    assert.equal(token, "variableName");
    assert.deepEqual(state, createHighlightState());
}

test("test_class_word_expects_a_block_name_list_next", assertClassWordExpectsBlockNameListNext);
test("test_word_that_is_no_keyword_is_a_variable_name", assertOtherWordIsVariableName);
