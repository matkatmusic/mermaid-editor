import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../source/model/editor-graph-parse.ts";
import {
    buildChoiceAddedSource,
    buildDecisionInsertedAfterSource,
    buildStaticAddedAfterSource,
    buildStaticInsertedAfterSource,
} from "../../source/model/source-edit-insert-after.ts";
import {
    buildDecisionInsertedBeforeSource,
    buildStaticInsertedBeforeSource,
} from "../../source/model/source-edit-insert-before.ts";

function getThreeBlocksInARow(): string[] {
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"];
}

function getThreeBlocksAndTheirDeclarations(): string[] {
    return getThreeBlocksInARow().slice(0, 4);
}

function parseLines(lines: string[]) {
    return parseEditorGraph(lines.join("\n")).graph;
}

function assertInsertStaticBeforePutsANewBlockBetweenTheBlockAboveAndTheSelectedBlock() {
    const source = buildStaticInsertedBeforeSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.deepEqual(source.split("\n"), [...getThreeBlocksAndTheirDeclarations(), "  B_B --> B_C", '  B_NEW_1["New static block"]', "  B_A --> B_NEW_1", "  B_NEW_1 --> B_B"]);
}

function assertInsertStaticBeforeMakesEveryBlockAboveLeadToTheNewBlock() {
    const lines = ["flowchart TD", '  B_A["A"]', '  B_X["X"]', '  B_B["B"]', "  B_A --> B_B", "  B_X --> B_B"];
    const source = buildStaticInsertedBeforeSource(parseLines(lines), "B_B");
    assert.deepEqual(source.split("\n"), ["flowchart TD", '  B_A["A"]', '  B_X["X"]', '  B_B["B"]', '  B_NEW_1["New static block"]', "  B_A --> B_NEW_1", "  B_X --> B_NEW_1", "  B_NEW_1 --> B_B"]);
}

function assertInsertDecisionBeforePutsADecisionWithOneChoiceBeforeTheSelectedBlock() {
    const source = buildDecisionInsertedBeforeSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.deepEqual(source.split("\n"), [
        ...getThreeBlocksAndTheirDeclarations(), "  B_B --> B_C",
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_NEW["New choice"]', "  Q_NEW_1 --> Q_CHOICE_NEW_1_NEW", "  B_A --> Q_NEW_1", "  Q_CHOICE_NEW_1_NEW --> B_B",
    ]);
}

function assertInsertStaticAfterPutsANewBlockBetweenTheSelectedBlockAndTheBlockBelow() {
    const source = buildStaticInsertedAfterSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.deepEqual(source.split("\n"), [...getThreeBlocksAndTheirDeclarations(), "  B_A --> B_B", "  B_B --> B_NEW_1", '  B_NEW_1["New static block"]', "  B_NEW_1 --> B_C"]);
}

function assertInsertStaticAfterABlockWithNoBlockBelowAddsABlockWithNoArrowOut() {
    const source = buildStaticInsertedAfterSource(parseLines(["flowchart TD", '  B_A["A"]']), "B_A");
    assert.deepEqual(source.split("\n"), ["flowchart TD", '  B_A["A"]', "  B_A --> B_NEW_1", '  B_NEW_1["New static block"]']);
}

function assertInsertDecisionAfterPutsADecisionWithYesAndNoAfterTheSelectedBlock() {
    const source = buildDecisionInsertedAfterSource(parseLines(getThreeBlocksInARow()), "B_B", false);
    assert.deepEqual(source.split("\n"), [
        "flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B",
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_Y["Yes"]', '  Q_CHOICE_NEW_1_N["No"]',
        "  B_B --> Q_NEW_1", "  Q_NEW_1 --> Q_CHOICE_NEW_1_Y", "  Q_NEW_1 --> Q_CHOICE_NEW_1_N", "  Q_CHOICE_NEW_1_Y --> B_C",
    ]);
}

function assertInsertDecisionAfterInAViewThatLimitsEditsAddsOnlyTheYesChoice() {
    const source = buildDecisionInsertedAfterSource(parseLines(getThreeBlocksInARow()), "B_B", true);
    assert.deepEqual(source.split("\n"), [
        "flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B",
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_Y["Yes"]',
        "  B_B --> Q_NEW_1", "  Q_NEW_1 --> Q_CHOICE_NEW_1_Y", "  Q_CHOICE_NEW_1_Y --> B_C",
    ]);
}

function assertAddStaticAfterGivesTheSelectedBlockANewBlockAndLeavesTheOldBlockBelowApart() {
    const source = buildStaticAddedAfterSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.deepEqual(source.split("\n"), [...getThreeBlocksAndTheirDeclarations(), "  B_A --> B_B", "  B_B --> B_NEW_1", '  B_NEW_1["New static block"]']);
}

function assertAddChoiceGivesADecisionANewChoice() {
    const lines = ["flowchart TD", '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', "  Q_ASK --> Q_CHOICE_ASK_YES"];
    const source = buildChoiceAddedSource(parseLines(lines), "Q_ASK");
    assert.deepEqual(source.split("\n"), [...lines, '  Q_CHOICE_ASK_NEW["New choice"]', "  Q_ASK --> Q_CHOICE_ASK_NEW"]);
}

function assertAddChoiceNumbersTheNewChoiceWhenANewChoiceExists() {
    const lines = ["flowchart TD", '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_NEW["New choice"]', "  Q_ASK --> Q_CHOICE_ASK_NEW"];
    const source = buildChoiceAddedSource(parseLines(lines), "Q_ASK");
    assert.deepEqual(source.split("\n"), [...lines, '  Q_CHOICE_ASK_NEW2["New choice"]', "  Q_ASK --> Q_CHOICE_ASK_NEW2"]);
}

test("test_insert_static_before_puts_a_new_block_between_the_block_above_and_the_selected_block", assertInsertStaticBeforePutsANewBlockBetweenTheBlockAboveAndTheSelectedBlock);
test("test_insert_static_before_makes_every_block_above_lead_to_the_new_block", assertInsertStaticBeforeMakesEveryBlockAboveLeadToTheNewBlock);
test("test_insert_decision_before_puts_a_decision_with_one_choice_before_the_selected_block", assertInsertDecisionBeforePutsADecisionWithOneChoiceBeforeTheSelectedBlock);
test("test_insert_static_after_puts_a_new_block_between_the_selected_block_and_the_block_below", assertInsertStaticAfterPutsANewBlockBetweenTheSelectedBlockAndTheBlockBelow);
test("test_insert_static_after_a_block_with_no_block_below_adds_a_block_with_no_arrow_out", assertInsertStaticAfterABlockWithNoBlockBelowAddsABlockWithNoArrowOut);
test("test_insert_decision_after_puts_a_decision_with_yes_and_no_after_the_selected_block", assertInsertDecisionAfterPutsADecisionWithYesAndNoAfterTheSelectedBlock);
test("test_insert_decision_after_in_a_view_that_limits_edits_adds_only_the_yes_choice", assertInsertDecisionAfterInAViewThatLimitsEditsAddsOnlyTheYesChoice);
test("test_add_static_after_gives_the_selected_block_a_new_block_and_leaves_the_old_block_below_apart", assertAddStaticAfterGivesTheSelectedBlockANewBlockAndLeavesTheOldBlockBelowApart);
test("test_add_choice_gives_a_decision_a_new_choice", assertAddChoiceGivesADecisionANewChoice);
test("test_add_choice_numbers_the_new_choice_when_a_new_choice_exists", assertAddChoiceNumbersTheNewChoiceWhenANewChoiceExists);
