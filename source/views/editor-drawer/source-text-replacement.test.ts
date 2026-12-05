import { test } from "node:test";
import assert from "node:assert/strict";
import { getChangedMiddleReplacement } from "./source-text-replacement.ts";

function assertReplacesOnlyTheChangedMiddle(): void {
    // Scenario: two texts share a start and an end. Step: the replacement covers only the part between them.
    const replacement = getChangedMiddleReplacement("flowchart A-->B", "flowchart A-->C");
    assert.deepEqual(replacement, { from: 14, to: 15, insert: "C" });
}

function assertInsertsTextWhereTheOldTextHasAGap(): void {
    // Scenario: the new text only adds characters. Step: the replacement range is empty and holds the added text.
    const replacement = getChangedMiddleReplacement("ab", "aXYb");
    assert.deepEqual(replacement, { from: 1, to: 1, insert: "XY" });
}

test("test_getChangedMiddleReplacement_replaces_only_the_changed_middle", assertReplacesOnlyTheChangedMiddle);

test("test_getChangedMiddleReplacement_inserts_text_where_the_old_text_has_a_gap", assertInsertsTextWhereTheOldTextHasAGap);
