import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editor-graph-parse.ts";
import { buildChoicesRemovedSource, buildQuestionRemovedSource } from "./source-edit-remove-question.ts";

function getDeclarations(): string {
    return 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_ONE{"one"}\n  Q_CHOICE1["yes"]\n  Q_CHOICE2["no"]\n  Q_TWO{"two"}\n  Q_THREE{"three"}';
}

function getTwoChoiceArrows(): string {
    return '  Q_ZERO --> Q_ONE\n  Q_ONE --> Q_CHOICE1\n  Q_CHOICE1 --> Q_TWO\n  Q_ONE --> Q_CHOICE2\n  Q_CHOICE2 --> Q_THREE';
}

function assertRemovingAQuestionJoinsTheParentToTheFirstKeptChoiceTarget(): void {
    // Scenario: Q_ONE has two choices; keeping the first joins Q_ZERO to Q_TWO and drops the choices.
    const { graph } = parseEditorGraph(`${getDeclarations()}\n${getTwoChoiceArrows()}`);
    const source = buildQuestionRemovedSource(graph, "Q_ONE", ["Q_CHOICE1", "Q_CHOICE2"], 0);
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO --> Q_TWO');
}

function assertRemovingAQuestionJoinsTheParentToTheSecondKeptChoiceTarget(): void {
    // Scenario: keeping the second choice joins Q_ZERO to Q_THREE.
    const { graph } = parseEditorGraph(`${getDeclarations()}\n${getTwoChoiceArrows()}`);
    const source = buildQuestionRemovedSource(graph, "Q_ONE", ["Q_CHOICE1", "Q_CHOICE2"], 1);
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO --> Q_THREE');
}

function assertTheArrowInKeepsItsTextOverTheArrowOut(): void {
    // Scenario: both arrows have text; the joined arrow keeps the text of the arrow in.
    const { graph } = parseEditorGraph(`${getDeclarations()}\n  Q_ZERO -- "in" --> Q_ONE\n  Q_ONE -- "out" --> Q_TWO`);
    const source = buildQuestionRemovedSource(graph, "Q_ONE", ["Q_TWO"], 0);
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_CHOICE1["yes"]\n  Q_CHOICE2["no"]\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO -- "in" --> Q_TWO');
}

function assertTheArrowOutGivesItsTextWhenTheArrowInHasNone(): void {
    // Scenario: only the arrow out has text; the joined arrow takes that text.
    const { graph } = parseEditorGraph(`${getDeclarations()}\n  Q_ZERO --> Q_ONE\n  Q_ONE -- "out" --> Q_TWO`);
    const source = buildQuestionRemovedSource(graph, "Q_ONE", ["Q_TWO"], 0);
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_CHOICE1["yes"]\n  Q_CHOICE2["no"]\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO -- "out" --> Q_TWO');
}

function assertAKeptChoiceWithNoChildLeavesTheParentNothingToJoin(): void {
    // Scenario: the kept choice leads nowhere, so no joined arrow is written.
    const { graph } = parseEditorGraph(`${getDeclarations()}\n  Q_ZERO --> Q_ONE\n  Q_ONE --> Q_CHOICE1`);
    const source = buildQuestionRemovedSource(graph, "Q_ONE", ["Q_CHOICE1"], 0);
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_CHOICE2["no"]\n  Q_TWO{"two"}\n  Q_THREE{"three"}');
}

function assertRemovingChoicesKeepsTheQuestionAndItsParentArrow(): void {
    // Scenario: only the choices of Q_ONE go; Q_ONE and the arrow from Q_ZERO stay.
    const { graph } = parseEditorGraph(`${getDeclarations()}\n${getTwoChoiceArrows()}`);
    const source = buildChoicesRemovedSource(graph, "Q_ONE");
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_ONE{"one"}\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO --> Q_ONE');
}

test("test_removing_a_question_joins_the_parent_to_the_first_kept_choice_target", assertRemovingAQuestionJoinsTheParentToTheFirstKeptChoiceTarget);
test("test_removing_a_question_joins_the_parent_to_the_second_kept_choice_target", assertRemovingAQuestionJoinsTheParentToTheSecondKeptChoiceTarget);
test("test_the_arrow_in_keeps_its_text_over_the_arrow_out", assertTheArrowInKeepsItsTextOverTheArrowOut);
test("test_the_arrow_out_gives_its_text_when_the_arrow_in_has_none", assertTheArrowOutGivesItsTextWhenTheArrowInHasNone);
test("test_a_kept_choice_with_no_child_leaves_the_parent_nothing_to_join", assertAKeptChoiceWithNoChildLeavesTheParentNothingToJoin);
test("test_removing_choices_keeps_the_question_and_its_parent_arrow", assertRemovingChoicesKeepsTheQuestionAndItsParentArrow);
