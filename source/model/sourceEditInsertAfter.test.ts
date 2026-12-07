import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editorGraphParse.ts";
import {
    buildChoiceAddedSource,
    buildDecisionInsertedAfterSource,
    buildStaticAddedAfterSource,
    buildStaticInsertedAfterSource,
} from "./sourceEditInsertAfter.ts";

function getThreeBlocksInARow(): string[] {
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"];
}

function parseLines(lines: string[]) {
    return parseEditorGraph(lines.join("\n")).graph;
}

function assertStaticInsertedAfterPutsANewBlockBelowTheSelectedBlock(): void {
    // Step: insert a static block after B_B. Check the new block sits between B_B and B_C.
    const source = buildStaticInsertedAfterSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.deepEqual(source.split("\n"), ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_NEW_1", '  B_NEW_1["New static block"]', "  B_NEW_1 --> B_C"]);
}

function assertDecisionInsertedAfterAddsYesAndNoChoices(): void {
    // Step: insert a decision after B_B. Check the old block below hangs under the Yes choice.
    const source = buildDecisionInsertedAfterSource(parseLines(getThreeBlocksInARow()), "B_B", false);
    assert.deepEqual(source.split("\n"), [
        "flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B",
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_Y["Yes"]', '  Q_CHOICE_NEW_1_N["No"]',
        "  B_B --> Q_NEW_1", "  Q_NEW_1 --> Q_CHOICE_NEW_1_Y", "  Q_NEW_1 --> Q_CHOICE_NEW_1_N", "  Q_CHOICE_NEW_1_Y --> B_C",
    ]);
}

function assertDecisionInsertedAfterInAViewAddsOnlyTheYesChoice(): void {
    // Step: insert a decision after B_B with the view on. Check there is no No choice.
    const source = buildDecisionInsertedAfterSource(parseLines(getThreeBlocksInARow()), "B_B", true);
    assert.deepEqual(source.split("\n"), [
        "flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B",
        '  Q_NEW_1{{"New Decision"}}', '  Q_CHOICE_NEW_1_Y["Yes"]',
        "  B_B --> Q_NEW_1", "  Q_NEW_1 --> Q_CHOICE_NEW_1_Y", "  Q_CHOICE_NEW_1_Y --> B_C",
    ]);
}

function assertStaticAddedAfterLeavesTheOldBlockBelowApart(): void {
    // Step: add a static block after B_B. Check the new block has no arrow out.
    // Check B_C stays unlinked from the new block.
    const source = buildStaticAddedAfterSource(parseLines(getThreeBlocksInARow()), "B_B");
    assert.deepEqual(source.split("\n"), ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_NEW_1", '  B_NEW_1["New static block"]']);
}

function assertChoiceAddedGivesTheDecisionANewChoice(): void {
    // Step: add a choice to Q_ASK. Check the new choice and its arrow are appended.
    const lines = ["flowchart TD", '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', "  Q_ASK --> Q_CHOICE_ASK_YES"];
    const source = buildChoiceAddedSource(parseLines(lines), "Q_ASK");
    assert.deepEqual(source.split("\n"), [...lines, '  Q_CHOICE_ASK_NEW["New choice"]', "  Q_ASK --> Q_CHOICE_ASK_NEW"]);
}

test("test_buildStaticInsertedAfterSource_puts_a_new_block_below_the_selected_block", assertStaticInsertedAfterPutsANewBlockBelowTheSelectedBlock);

test("test_buildDecisionInsertedAfterSource_adds_yes_and_no_choices", assertDecisionInsertedAfterAddsYesAndNoChoices);

test("test_buildDecisionInsertedAfterSource_in_a_view_adds_only_the_yes_choice", assertDecisionInsertedAfterInAViewAddsOnlyTheYesChoice);

test("test_buildStaticAddedAfterSource_leaves_the_old_block_below_apart", assertStaticAddedAfterLeavesTheOldBlockBelowApart);

test("test_buildChoiceAddedSource_gives_the_decision_a_new_choice", assertChoiceAddedGivesTheDecisionANewChoice);
