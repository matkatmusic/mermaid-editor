import { test } from "node:test";
import assert from "node:assert/strict";
import { assertNewDecisionHasOneLeadingChoiceInto } from "./insertBeforeAssertions.ts";

const targetId = "B_TARGET";

const validSource = [
    'Q_NEW_1{{"New Decision"}}',
    'Q_CHOICE_NEW_1_NEW["New choice"]',
    "Q_NEW_1 --> Q_CHOICE_NEW_1_NEW",
    `Q_CHOICE_NEW_1_NEW --> ${targetId}`,
].join("\n");

test("test_assertNewDecisionHasOneLeadingChoiceInto_accepts_a_valid_source", () => {
    // Step 1: call the function with a source that has the decision, the choice, and both links.
    // Step 2: check that the function does not throw.
    assert.doesNotThrow(() => assertNewDecisionHasOneLeadingChoiceInto(validSource, targetId));
});

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_decision_line_is_missing", () => {
    // Step 1: remove the decision line from the valid source.
    const source = validSource.replace('Q_NEW_1{{"New Decision"}}\n', "");
    // Step 2: check that the function throws.
    assert.throws(() => assertNewDecisionHasOneLeadingChoiceInto(source, targetId));
});

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_choice_line_is_missing", () => {
    // Step 1: remove the choice line from the valid source.
    const source = validSource.replace('Q_CHOICE_NEW_1_NEW["New choice"]\n', "");
    // Step 2: check that the function throws.
    assert.throws(() => assertNewDecisionHasOneLeadingChoiceInto(source, targetId));
});

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_decision_does_not_link_to_the_choice", () => {
    // Step 1: remove the link from the decision to the choice.
    const source = validSource.replace("Q_NEW_1 --> Q_CHOICE_NEW_1_NEW\n", "");
    // Step 2: check that the function throws.
    assert.throws(() => assertNewDecisionHasOneLeadingChoiceInto(source, targetId));
});

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_decision_has_two_outgoing_links", () => {
    // Step 1: add a second link out of the decision.
    const source = `${validSource}\nQ_NEW_1 --> B_OTHER`;
    // Step 2: check that the function throws.
    assert.throws(() => assertNewDecisionHasOneLeadingChoiceInto(source, targetId));
});

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_choice_does_not_link_to_the_target", () => {
    // Step 1: remove the link from the choice to the target.
    const source = validSource.replace(`\nQ_CHOICE_NEW_1_NEW --> ${targetId}`, "");
    // Step 2: check that the function throws.
    assert.throws(() => assertNewDecisionHasOneLeadingChoiceInto(source, targetId));
});

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_choice_links_to_a_different_target", () => {
    // Step 1: ask for a target id that the choice does not link to.
    // Step 2: check that the function throws.
    assert.throws(() => assertNewDecisionHasOneLeadingChoiceInto(validSource, "B_ELSEWHERE"));
});

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_for_an_empty_source", () => {
    // Step 1: call the function with an empty source.
    // Step 2: check that the function throws.
    assert.throws(() => assertNewDecisionHasOneLeadingChoiceInto("", targetId));
});
