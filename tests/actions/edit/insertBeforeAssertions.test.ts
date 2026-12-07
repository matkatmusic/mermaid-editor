import { test } from "node:test";
import assert from "node:assert/strict";
import { assertNewDecisionHasOneLeadingChoiceInto } from "./insertBeforeAssertions.ts";

function getTargetId() {
    return "B_TARGET";
}

function getValidSource() {
    return [
        'Q_NEW_1{{"New Decision"}}',
        'Q_CHOICE_NEW_1_NEW["New choice"]',
        "Q_NEW_1 --> Q_CHOICE_NEW_1_NEW",
        `Q_CHOICE_NEW_1_NEW --> ${getTargetId()}`,
    ].join("\n");
}

function assertValidSourceIsAccepted() {
    // Step 1: call the function with a source that has the decision, the choice, and both links.
    function assertValidSourcePasses() {
        assertNewDecisionHasOneLeadingChoiceInto(getValidSource(), getTargetId());
    }
    // Step 2: check that the function does not throw.
    assert.doesNotThrow(assertValidSourcePasses);
}

function assertMissingDecisionLineThrows() {
    // Step 1: remove the decision line from the valid source.
    const source = getValidSource().replace('Q_NEW_1{{"New Decision"}}\n', "");
    function assertSourceIsRejected() {
        assertNewDecisionHasOneLeadingChoiceInto(source, getTargetId());
    }
    // Step 2: check that the function throws.
    assert.throws(assertSourceIsRejected);
}

function assertMissingChoiceLineThrows() {
    // Step 1: remove the choice line from the valid source.
    const source = getValidSource().replace('Q_CHOICE_NEW_1_NEW["New choice"]\n', "");
    function assertSourceIsRejected() {
        assertNewDecisionHasOneLeadingChoiceInto(source, getTargetId());
    }
    // Step 2: check that the function throws.
    assert.throws(assertSourceIsRejected);
}

function assertMissingDecisionToChoiceLinkThrows() {
    // Step 1: remove the link from the decision to the choice.
    const source = getValidSource().replace("Q_NEW_1 --> Q_CHOICE_NEW_1_NEW\n", "");
    function assertSourceIsRejected() {
        assertNewDecisionHasOneLeadingChoiceInto(source, getTargetId());
    }
    // Step 2: check that the function throws.
    assert.throws(assertSourceIsRejected);
}

function assertSecondOutgoingLinkThrows() {
    // Step 1: add a second link out of the decision.
    const source = `${getValidSource()}\nQ_NEW_1 --> B_OTHER`;
    function assertSourceIsRejected() {
        assertNewDecisionHasOneLeadingChoiceInto(source, getTargetId());
    }
    // Step 2: check that the function throws.
    assert.throws(assertSourceIsRejected);
}

function assertMissingChoiceToTargetLinkThrows() {
    // Step 1: remove the link from the choice to the target.
    const source = getValidSource().replace(`\nQ_CHOICE_NEW_1_NEW --> ${getTargetId()}`, "");
    function assertSourceIsRejected() {
        assertNewDecisionHasOneLeadingChoiceInto(source, getTargetId());
    }
    // Step 2: check that the function throws.
    assert.throws(assertSourceIsRejected);
}

function assertDifferentTargetThrows() {
    // Step 1: ask for a target id that the choice does not link to.
    function assertSourceIsRejected() {
        assertNewDecisionHasOneLeadingChoiceInto(getValidSource(), "B_ELSEWHERE");
    }
    // Step 2: check that the function throws.
    assert.throws(assertSourceIsRejected);
}

function assertEmptySourceThrows() {
    // Step 1: call the function with an empty source.
    function assertSourceIsRejected() {
        assertNewDecisionHasOneLeadingChoiceInto("", getTargetId());
    }
    // Step 2: check that the function throws.
    assert.throws(assertSourceIsRejected);
}

test("test_assertNewDecisionHasOneLeadingChoiceInto_accepts_a_valid_source", assertValidSourceIsAccepted);

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_decision_line_is_missing", assertMissingDecisionLineThrows);

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_choice_line_is_missing", assertMissingChoiceLineThrows);

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_decision_does_not_link_to_the_choice", assertMissingDecisionToChoiceLinkThrows);

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_decision_has_two_outgoing_links", assertSecondOutgoingLinkThrows);

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_choice_does_not_link_to_the_target", assertMissingChoiceToTargetLinkThrows);

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_when_the_choice_links_to_a_different_target", assertDifferentTargetThrows);

test("test_assertNewDecisionHasOneLeadingChoiceInto_throws_for_an_empty_source", assertEmptySourceThrows);
