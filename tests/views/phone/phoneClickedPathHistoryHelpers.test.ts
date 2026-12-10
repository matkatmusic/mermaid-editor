import { test } from "node:test";
import assert from "node:assert/strict";
import { assertHistoryShowsClickedQuestionAndChosenAnswer } from "./phoneClickedPathHistoryHelpers.ts";

function buildGoodMeasurement() {
    return { historyHeight: 150, hasClickedQuestion: true, hasChosenAnswer: true, clickedQuestionVisible: true, chosenAnswerVisible: true };
}

function assertGoodMeasurementPasses() {
    assertHistoryShowsClickedQuestionAndChosenAnswer(buildGoodMeasurement());
}

function assertTallHistoryWithBothVisiblePasses() {
    assert.doesNotThrow(assertGoodMeasurementPasses);
}

function assertEachFaultFails() {
    // Scenario: a short history, a hidden question, and a hidden answer each fail on their own.
    const faults = [{ historyHeight: 149 }, { clickedQuestionVisible: false }, { chosenAnswerVisible: false }];
    for (const fault of faults) {
        function assertFaultedMeasurementFails() {
            assertHistoryShowsClickedQuestionAndChosenAnswer({ ...buildGoodMeasurement(), ...fault });
        }
        assert.throws(assertFaultedMeasurementFails);
    }
}

test("test_a_tall_history_with_the_question_and_answer_visible_passes", assertTallHistoryWithBothVisiblePasses);
test("test_a_short_history_or_a_hidden_question_or_answer_fails", assertEachFaultFails);
