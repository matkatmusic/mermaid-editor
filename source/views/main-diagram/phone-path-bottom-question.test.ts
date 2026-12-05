import { test } from "node:test";
import assert from "node:assert/strict";
import { clearStalePhonePath, findBottomQuestionId } from "./phone-path-bottom-question.ts";
import type { Edge, EditorGraph } from "../../model/editor-types.ts";

function getEdges(): Edge[] {
    return [["a", "b"], ["b", "c"], ["b", "d"]];
}

function assertClearStalePhonePathEmptiesPathWithIdThatIsNotArrowTarget(): void {
    // Scenario: a path id that no arrow points to makes the whole path empty.
    const phonePath = ["b", "gone"];
    clearStalePhonePath(phonePath, getEdges());
    assert.deepEqual(phonePath, []);
}

function assertClearStalePhonePathKeepsPathWhenEveryIdIsArrowTarget(): void {
    // Scenario: every path id is an arrow target, so the path stays.
    const phonePath = ["b", "c"];
    clearStalePhonePath(phonePath, getEdges());
    assert.deepEqual(phonePath, ["b", "c"]);
}

function assertFindBottomQuestionIdUsesFocusedQuestion(): void {
    // Scenario: a focused node of kind question is the bottom question.
    const graph = { nodes: new Map([["c", { kind: "question" }]]) } as unknown as EditorGraph;
    assert.equal(findBottomQuestionId(graph, getEdges(), ["a", "b"], "c"), "c");
}

function assertFindBottomQuestionIdTakesLastIdWithMoreThanOneArrowOut(): void {
    // Scenario: with no focused question, the last id of the slice that has two arrows out wins.
    const graph = { nodes: new Map() } as unknown as EditorGraph;
    assert.equal(findBottomQuestionId(graph, getEdges(), ["a", "b", "c"], null), "b");
}

function assertFindBottomQuestionIdIsUndefinedWhenNoIdHasBranch(): void {
    // Scenario: no id of the slice has two arrows out.
    const graph = { nodes: new Map() } as unknown as EditorGraph;
    assert.equal(findBottomQuestionId(graph, getEdges(), ["a", "c"], null), undefined);
}

test("test_clearStalePhonePath_empties_a_path_with_an_id_that_is_not_an_arrow_target", assertClearStalePhonePathEmptiesPathWithIdThatIsNotArrowTarget);
test("test_clearStalePhonePath_keeps_a_path_when_every_id_is_an_arrow_target", assertClearStalePhonePathKeepsPathWhenEveryIdIsArrowTarget);
test("test_findBottomQuestionId_uses_the_focused_question", assertFindBottomQuestionIdUsesFocusedQuestion);
test("test_findBottomQuestionId_takes_the_last_id_with_more_than_one_arrow_out", assertFindBottomQuestionIdTakesLastIdWithMoreThanOneArrowOut);
test("test_findBottomQuestionId_is_undefined_when_no_id_has_a_branch", assertFindBottomQuestionIdIsUndefinedWhenNoIdHasBranch);
