import { test } from "node:test";
import assert from "node:assert/strict";
import { countCommonEndCharacters, countCommonStartCharacters } from "./common-text.ts";

test("test_countCommonStartCharacters_counts_the_shared_prefix", () => {
    // "abcdef" and "abcxyz" share "abc".
    assert.equal(countCommonStartCharacters("abcdef", "abcxyz"), 3);
});

test("test_countCommonStartCharacters_is_zero_when_first_characters_differ", () => {
    assert.equal(countCommonStartCharacters("abc", "xbc"), 0);
});

test("test_countCommonStartCharacters_stops_at_the_end_of_the_first_string", () => {
    assert.equal(countCommonStartCharacters("abc", "abcdef"), 3);
});

test("test_countCommonEndCharacters_counts_the_shared_suffix", () => {
    // "abcdef" and "xyzdef" share "def".
    assert.equal(countCommonEndCharacters("abcdef", "xyzdef"), 3);
});

test("test_countCommonEndCharacters_is_zero_when_last_characters_differ", () => {
    assert.equal(countCommonEndCharacters("abc", "abx"), 0);
});

test("test_countCommonEndCharacters_stops_at_the_start_of_the_first_string", () => {
    assert.equal(countCommonEndCharacters("def", "abcdef"), 3);
});
