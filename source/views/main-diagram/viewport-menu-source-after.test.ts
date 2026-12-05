import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../model/editor-graph-parse.ts";
import {
    buildSourceAfterNoChange,
    buildSourceAfterOneBlock,
    buildSourceAfterRemoveAndDelink,
} from "./viewport-menu-source-after.ts";

function getQuestionSource(): string {
    return 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_ONE{"one"}\n  Q_CHOICE1["yes"]\n  Q_CHOICE2["no"]\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO --> Q_ONE\n  Q_ONE --> Q_CHOICE1\n  Q_CHOICE1 --> Q_TWO\n  Q_ONE --> Q_CHOICE2\n  Q_CHOICE2 --> Q_THREE';
}

function assertNoChangeSourceIsTheGraphLinesJoined(): void {
    // Step: parse a diagram.
    const { graph } = parseEditorGraph(getQuestionSource());
    // Step: ask for the source after no change.
    const source = buildSourceAfterNoChange({ graph, selectedIds: ["Q_ONE"] });
    // Step: the source is the same as the input.
    assert.equal(source, getQuestionSource());
}

function assertOneBlockSourcePassesTheGraphAndFirstSelectedId(): void {
    // Step: parse a diagram.
    const { graph } = parseEditorGraph(getQuestionSource());
    // Step: build the function with a fake text function that echoes its inputs.
    function buildEchoText(echoedGraph: unknown, nodeId: string): string {
        return `${echoedGraph === graph}:${nodeId}`;
    }
    const buildSourceAfter = buildSourceAfterOneBlock(buildEchoText);
    // Step: the fake function gets the same graph and the first selected id.
    assert.equal(buildSourceAfter({ graph, selectedIds: ["Q_TWO", "Q_THREE"] }), "true:Q_TWO");
}

function assertRemoveAndDelinkOfAQuestionJoinsTheParentToTheFirstChoiceTarget(): void {
    // Step: parse a diagram where Q_ONE has two choices.
    const { graph } = parseEditorGraph(getQuestionSource());
    // Step: remove the question Q_ONE.
    const source = buildSourceAfterRemoveAndDelink({ graph, selectedIds: ["Q_ONE"] });
    // Step: the parent joins the target of the first choice.
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}\n  Q_TWO{"two"}\n  Q_THREE{"three"}\n  Q_ZERO --> Q_TWO');
}

function assertRemoveAndDelinkOfAQuestionWithNoChoiceRemovesOnlyTheQuestion(): void {
    // Step: parse a diagram where Q_ONE has no choice.
    const { graph } = parseEditorGraph('flowchart TD\n  Q_ZERO{"zero"}\n  Q_ONE{"one"}\n  Q_ZERO --> Q_ONE');
    // Step: remove the question Q_ONE.
    const source = buildSourceAfterRemoveAndDelink({ graph, selectedIds: ["Q_ONE"] });
    // Step: Q_ONE and its arrow are gone.
    assert.equal(source, 'flowchart TD\n  Q_ZERO{"zero"}');
}

function assertRemoveAndDelinkOfTwoSelectedNodesRemovesBoth(): void {
    // Step: parse a diagram.
    const { graph } = parseEditorGraph(getQuestionSource());
    // Step: remove two nodes together.
    const source = buildSourceAfterRemoveAndDelink({ graph, selectedIds: ["Q_TWO", "Q_THREE"] });
    // Step: neither node is in the source.
    assert.equal(source.includes("Q_TWO{"), false);
    assert.equal(source.includes("Q_THREE{"), false);
}

test("test_no_change_source_is_the_graph_lines_joined", assertNoChangeSourceIsTheGraphLinesJoined);
test("test_one_block_source_passes_the_graph_and_first_selected_id", assertOneBlockSourcePassesTheGraphAndFirstSelectedId);
test("test_remove_and_delink_of_a_question_joins_the_parent_to_the_first_choice_target", assertRemoveAndDelinkOfAQuestionJoinsTheParentToTheFirstChoiceTarget);
test("test_remove_and_delink_of_a_question_with_no_choice_removes_only_the_question", assertRemoveAndDelinkOfAQuestionWithNoChoiceRemovesOnlyTheQuestion);
test("test_remove_and_delink_of_two_selected_nodes_removes_both", assertRemoveAndDelinkOfTwoSelectedNodesRemovesBoth);
