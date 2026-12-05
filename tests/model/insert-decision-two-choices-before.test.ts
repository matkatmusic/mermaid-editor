import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../source/model/editor-graph-parse.ts";
import { buildDecisionWithTwoChoicesInsertedBeforeSource } from "../../source/model/source-edit-insert-before.ts";

function getThreeBlocksInARow(): string[] {
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"];
}

function parseLines(lines: string[]) {
    return parseEditorGraph(lines.join("\n")).graph;
}

function assertYesAndNoAreBeforeTheSelectedBlock(): void {
    const source = buildDecisionWithTwoChoicesInsertedBeforeSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.deepEqual(source.split("\n"), [
        "flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_B --> B_C",
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_Y["Yes"]', '  Q_CHOICE_NEW_1_N["No"]',
        "  Q_NEW_1 --> Q_CHOICE_NEW_1_Y", "  Q_NEW_1 --> Q_CHOICE_NEW_1_N", "  B_A --> Q_NEW_1", "  Q_CHOICE_NEW_1_Y --> B_B",
    ]);
}

function assertNoBlockFollowsTheNoChoice(): void {
    const source = buildDecisionWithTwoChoicesInsertedBeforeSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.ok(!source.includes("Q_CHOICE_NEW_1_N -->"));
}

function assertEveryBlockAboveLeadsToTheDecision(): void {
    const lines = ["flowchart TD", '  B_A["A"]', '  B_X["X"]', '  B_B["B"]', "  B_A --> B_B", "  B_X --> B_B"];
    const source = buildDecisionWithTwoChoicesInsertedBeforeSource(parseLines(lines), "B_B");
    assert.deepEqual(source.split("\n"), [
        "flowchart TD", '  B_A["A"]', '  B_X["X"]', '  B_B["B"]',
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_Y["Yes"]', '  Q_CHOICE_NEW_1_N["No"]',
        "  Q_NEW_1 --> Q_CHOICE_NEW_1_Y", "  Q_NEW_1 --> Q_CHOICE_NEW_1_N", "  B_A --> Q_NEW_1", "  B_X --> Q_NEW_1", "  Q_CHOICE_NEW_1_Y --> B_B",
    ]);
}

function assertFirstBlockGetsNoArrowIntoTheDecision(): void {
    const source = buildDecisionWithTwoChoicesInsertedBeforeSource(parseLines(getThreeBlocksInARow()), "B_A");
    assert.deepEqual(source.split("\n"), [
        ...getThreeBlocksInARow(),
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_Y["Yes"]', '  Q_CHOICE_NEW_1_N["No"]',
        "  Q_NEW_1 --> Q_CHOICE_NEW_1_Y", "  Q_NEW_1 --> Q_CHOICE_NEW_1_N", "  Q_CHOICE_NEW_1_Y --> B_A",
    ]);
}

test("test_insert_decision_with_two_choices_before_puts_yes_and_no_before_the_selected_block", assertYesAndNoAreBeforeTheSelectedBlock);

test("test_insert_decision_with_two_choices_before_gives_no_block_after_the_no_choice", assertNoBlockFollowsTheNoChoice);

test("test_insert_decision_with_two_choices_before_makes_every_block_above_lead_to_the_decision", assertEveryBlockAboveLeadsToTheDecision);

test("test_insert_decision_with_two_choices_before_the_first_block_adds_no_arrow_into_the_decision", assertFirstBlockGetsNoArrowIntoTheDecision);
