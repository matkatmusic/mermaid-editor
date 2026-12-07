import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editorGraphParse.ts";
import { buildDecisionInsertedBeforeSource, buildDecisionWithTwoChoicesInsertedBeforeSource, buildLeadingStaticAddedSource, buildStaticInsertedBeforeSource } from "./sourceEditInsertBefore.ts";

function getPlainSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

function getLabeledSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A -- "go" --> B_B';
}

function getChainedSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B --> B_C';
}

function getInlineDeclarationSource(): string {
    return 'flowchart TD\n  B_A["A"] --> B_B\n  B_B["B"]';
}

function assertStaticInsertedBeforePutsTheNewBlockBetweenTheBlockAboveAndTheSelectedBlock(): void {
    const { graph } = parseEditorGraph(getPlainSource());
    assert.equal(
        buildStaticInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_NEW_1["New static block"]\n  B_A --> B_NEW_1\n  B_NEW_1 --> B_B',
    );
}

function assertStaticInsertedBeforeKeepsTheLabelOfTheArrowAbove(): void {
    const { graph } = parseEditorGraph(getLabeledSource());
    assert.equal(
        buildStaticInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_NEW_1["New static block"]\n  B_A -- "go" --> B_NEW_1\n  B_NEW_1 --> B_B',
    );
}

function assertStaticInsertedBeforeRecreatesTheOtherSegmentsOfAChainedLine(): void {
    const { graph } = parseEditorGraph(getChainedSource());
    assert.equal(
        buildStaticInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_NEW_1["New static block"]\n  B_A --> B_NEW_1\n  B_NEW_1 --> B_B\n  B_B --> B_C',
    );
}

function assertStaticInsertedBeforeHandlesAnArrowLineThatAlsoDeclaresTheBlockAbove(): void {
    const { graph } = parseEditorGraph(getInlineDeclarationSource());
    assert.equal(
        buildStaticInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_B["B"]\n  B_NEW_1["New static block"]\n  B_A --> B_NEW_1\n  B_NEW_1 --> B_B',
    );
}

function assertLeadingStaticAddedPutsANewBlockAboveTheSelectedBlock(): void {
    const { graph } = parseEditorGraph(getPlainSource());
    assert.equal(
        buildLeadingStaticAddedSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B\n  B_NEW_1["New static block"]\n  B_NEW_1 --> B_B',
    );
}

function assertDecisionInsertedBeforeAddsADecisionWithOneNewChoice(): void {
    const { graph } = parseEditorGraph(getPlainSource());
    assert.equal(
        buildDecisionInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_NEW["New choice"]\n  Q_NEW_1 --> Q_CHOICE_NEW_1_NEW\n  B_A --> Q_NEW_1\n  Q_CHOICE_NEW_1_NEW --> B_B',
    );
}

function assertDecisionInsertedBeforeKeepsTheLabelOfTheArrowAbove(): void {
    const { graph } = parseEditorGraph(getLabeledSource());
    assert.equal(
        buildDecisionInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_NEW["New choice"]\n  Q_NEW_1 --> Q_CHOICE_NEW_1_NEW\n  B_A -- "go" --> Q_NEW_1\n  Q_CHOICE_NEW_1_NEW --> B_B',
    );
}

function assertDecisionInsertedBeforeHandlesAnArrowLineThatAlsoDeclaresTheBlockAbove(): void {
    const { graph } = parseEditorGraph(getInlineDeclarationSource());
    assert.equal(
        buildDecisionInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_B["B"]\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_NEW["New choice"]\n  Q_NEW_1 --> Q_CHOICE_NEW_1_NEW\n  B_A --> Q_NEW_1\n  Q_CHOICE_NEW_1_NEW --> B_B',
    );
}

function assertDecisionWithTwoChoicesInsertedBeforeAddsYesAndNo(): void {
    const { graph } = parseEditorGraph(getPlainSource());
    assert.equal(
        buildDecisionWithTwoChoicesInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_Y["Yes"]\n  Q_CHOICE_NEW_1_N["No"]\n  Q_NEW_1 --> Q_CHOICE_NEW_1_Y\n  Q_NEW_1 --> Q_CHOICE_NEW_1_N\n  B_A --> Q_NEW_1\n  Q_CHOICE_NEW_1_Y --> B_B',
    );
}

function assertDecisionWithTwoChoicesInsertedBeforeKeepsTheLabelOfTheArrowAbove(): void {
    const { graph } = parseEditorGraph(getLabeledSource());
    assert.equal(
        buildDecisionWithTwoChoicesInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_Y["Yes"]\n  Q_CHOICE_NEW_1_N["No"]\n  Q_NEW_1 --> Q_CHOICE_NEW_1_Y\n  Q_NEW_1 --> Q_CHOICE_NEW_1_N\n  B_A -- "go" --> Q_NEW_1\n  Q_CHOICE_NEW_1_Y --> B_B',
    );
}

function assertDecisionWithTwoChoicesInsertedBeforeHandlesAnArrowLineThatAlsoDeclaresTheBlockAbove(): void {
    const { graph } = parseEditorGraph(getInlineDeclarationSource());
    assert.equal(
        buildDecisionWithTwoChoicesInsertedBeforeSource(graph, "B_B"),
        'flowchart TD\n  B_B["B"]\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_Y["Yes"]\n  Q_CHOICE_NEW_1_N["No"]\n  Q_NEW_1 --> Q_CHOICE_NEW_1_Y\n  Q_NEW_1 --> Q_CHOICE_NEW_1_N\n  B_A --> Q_NEW_1\n  Q_CHOICE_NEW_1_Y --> B_B',
    );
}

test("test_buildStaticInsertedBeforeSource_puts_the_new_block_between_the_block_above_and_the_selected_block", assertStaticInsertedBeforePutsTheNewBlockBetweenTheBlockAboveAndTheSelectedBlock);
test("test_buildStaticInsertedBeforeSource_keeps_the_label_of_the_arrow_above", assertStaticInsertedBeforeKeepsTheLabelOfTheArrowAbove);
test("test_buildStaticInsertedBeforeSource_recreates_the_other_segments_of_a_chained_line", assertStaticInsertedBeforeRecreatesTheOtherSegmentsOfAChainedLine);
test("test_buildStaticInsertedBeforeSource_handles_an_arrow_line_that_also_declares_the_block_above", assertStaticInsertedBeforeHandlesAnArrowLineThatAlsoDeclaresTheBlockAbove);
test("test_buildLeadingStaticAddedSource_adds_a_new_block_above_the_selected_block", assertLeadingStaticAddedPutsANewBlockAboveTheSelectedBlock);
test("test_buildDecisionInsertedBeforeSource_adds_a_decision_with_one_new_choice_before_the_selected_block", assertDecisionInsertedBeforeAddsADecisionWithOneNewChoice);
test("test_buildDecisionInsertedBeforeSource_keeps_the_label_of_the_arrow_above", assertDecisionInsertedBeforeKeepsTheLabelOfTheArrowAbove);
test("test_buildDecisionInsertedBeforeSource_handles_an_arrow_line_that_also_declares_the_block_above", assertDecisionInsertedBeforeHandlesAnArrowLineThatAlsoDeclaresTheBlockAbove);
test("test_buildDecisionWithTwoChoicesInsertedBeforeSource_adds_a_decision_with_yes_and_no_before_the_selected_block", assertDecisionWithTwoChoicesInsertedBeforeAddsYesAndNo);
test("test_buildDecisionWithTwoChoicesInsertedBeforeSource_keeps_the_label_of_the_arrow_above", assertDecisionWithTwoChoicesInsertedBeforeKeepsTheLabelOfTheArrowAbove);
test("test_buildDecisionWithTwoChoicesInsertedBeforeSource_handles_an_arrow_line_that_also_declares_the_block_above", assertDecisionWithTwoChoicesInsertedBeforeHandlesAnArrowLineThatAlsoDeclaresTheBlockAbove);
