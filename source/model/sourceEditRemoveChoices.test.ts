import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editorGraphParse.ts";
import { buildChoicesRemovedSource } from "./source-edit-remove-choices.ts";

function getDeclarations(): string {
    return 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_ONE{"one"}\n  Q_CHOICE1["yes"]\n  Q_CHOICE2["no"]\n  Q_TWO{"two"}\n  Q_THREE{"three"}';
}

function getTwoChoiceArrows(): string {
    return '  Q_ZERO --> Q_ONE\n  Q_ONE --> Q_CHOICE1\n  Q_CHOICE1 --> Q_TWO\n  Q_ONE --> Q_CHOICE2\n  Q_CHOICE2 --> Q_THREE';
}

function assertRemovingChoicesKeepsTheQuestionAndItsParentArrow(): void {
    // Scenario: only the choices of Q_ONE go; Q_ONE and the arrow from Q_ZERO stay.
    const { graph } = parseEditorGraph(`${getDeclarations()}\n${getTwoChoiceArrows()}`);
    const source = buildChoicesRemovedSource(graph, "Q_ONE");
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_ONE{"one"}\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO --> Q_ONE');
}

test("test_removing_choices_keeps_the_question_and_its_parent_arrow", assertRemovingChoicesKeepsTheQuestionAndItsParentArrow);
