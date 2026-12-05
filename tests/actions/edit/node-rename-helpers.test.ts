import { test } from "node:test";
import assert from "node:assert/strict";
import { countWholeWord } from "./node-rename-helpers.ts";

test("test_countWholeWord_counts_only_whole_word_matches", () => {
    assert.equal(countWholeWord("Q_MOOD --> Q_MOODY --> Q_MOOD", "Q_MOOD"), 2);
});

test("test_countWholeWord_returns_zero_when_word_is_absent", () => {
    assert.equal(countWholeWord("B_START --> B_END", "Q_MOOD"), 0);
});
