// Disabled for task #127: tests that only check source text are not wanted.
// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";

// const source = readFileSync(join(import.meta.dirname, "decision-search.ts"), "utf8");

// test("test_decision_search_counts_a_question_fed_by_a_decision_as_a_feeding_choice", () => {
//   assert.ok(source.includes("const isAnswerKind = isChoice || isQuestion;"));
// });

import { test } from "node:test";
import assert from "node:assert/strict";
import { findTrail } from "./decision-search.ts";

function assertFindTrailFollowsOnlyTheChosenAnswerAtAFork(): void {
    const bright = findTrail([['Q_A', 'B_B'], ['Q_A', 'B_C'], ['B_B', 'B_D'], ['B_C', 'B_E']], new Set(['B_C']));
    assert.deepEqual([...bright], ['Q_A', 'B_C', 'B_E']);
}

function assertFindTrailStopsAtAForkWithNoChosenAnswerAndKeepsEveryOption(): void {
    const bright = findTrail([['Q_A', 'B_B'], ['Q_A', 'B_C'], ['B_B', 'B_D']], new Set());
    assert.deepEqual([...bright], ['Q_A', 'B_B', 'B_C']);
}

test("test_find_trail_follows_only_the_chosen_answer_at_a_fork", assertFindTrailFollowsOnlyTheChosenAnswerAtAFork);

test("test_find_trail_stops_at_a_fork_with_no_chosen_answer_and_keeps_every_option", assertFindTrailStopsAtAForkWithNoChosenAnswerAndKeepsEveryOption);
