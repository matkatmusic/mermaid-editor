import { test } from "node:test";
import assert from "node:assert/strict";
import { isOneNodeOfKind, isRemovableSelection, isPairOfBlocksThatSwapChangesText } from "./viewportMenuConditions.ts";
import type { MenuContext } from "./viewportMenuConditions.ts";
import type { EditorGraph, EditorNodeKind } from "../../model/editorTypes.ts";

function createContext(kindsById: Record<string, EditorNodeKind>, selectedIds: string[]): MenuContext {
    const nodes = new Map();
    for (const [id, kind] of Object.entries(kindsById))
        nodes.set(id, { id, kind });
    const graph = { nodes, lines: [] } as unknown as EditorGraph;
    return { graph, selectedIds };
}

function assertIsOneNodeOfKindIsTrueForOneSelectedNodeOfAListedKind() {
    // Scenario: one selected question passes a question-or-block check.
    const context = createContext({ A: "question" }, ["A"]);
    assert.equal(isOneNodeOfKind("question", "block")(context), true);
}

function assertIsOneNodeOfKindIsFalseForTwoSelectedNodes() {
    // Scenario: two selected nodes never pass a one-node check.
    const context = createContext({ A: "block", B: "block" }, ["A", "B"]);
    assert.equal(isOneNodeOfKind("block")(context), false);
}

function assertIsRemovableSelectionIsFalseForAnEmptySelection() {
    // Scenario: nothing selected means nothing to remove.
    assert.equal(isRemovableSelection(createContext({}, [])), false);
}

function assertIsRemovableSelectionIsTrueWhenNoSelectedNodeIsAChoice() {
    // Scenario: a block and a question can both be removed.
    const context = createContext({ A: "block", B: "question" }, ["A", "B"]);
    assert.equal(isRemovableSelection(context), true);
}

function assertIsRemovableSelectionIsFalseWhenOneSelectedNodeIsAChoice() {
    // Scenario: one choice in the selection blocks the removal.
    const context = createContext({ A: "block", B: "choice" }, ["A", "B"]);
    assert.equal(isRemovableSelection(context), false);
}

function assertIsPairOfBlocksThatSwapChangesTextIsFalseWhenOneSelectedNodeIsNotABlock() {
    // Scenario: a swap needs two blocks; a question in the pair makes it false.
    const context = createContext({ A: "block", B: "question" }, ["A", "B"]);
    assert.equal(isPairOfBlocksThatSwapChangesText(context), false);
}

test("test_isOneNodeOfKind_is_true_for_one_selected_node_of_a_listed_kind", assertIsOneNodeOfKindIsTrueForOneSelectedNodeOfAListedKind);
test("test_isOneNodeOfKind_is_false_for_two_selected_nodes", assertIsOneNodeOfKindIsFalseForTwoSelectedNodes);
test("test_isRemovableSelection_is_false_for_an_empty_selection", assertIsRemovableSelectionIsFalseForAnEmptySelection);
test("test_isRemovableSelection_is_true_when_no_selected_node_is_a_choice", assertIsRemovableSelectionIsTrueWhenNoSelectedNodeIsAChoice);
test("test_isRemovableSelection_is_false_when_one_selected_node_is_a_choice", assertIsRemovableSelectionIsFalseWhenOneSelectedNodeIsAChoice);
test("test_isPairOfBlocksThatSwapChangesText_is_false_when_one_selected_node_is_not_a_block", assertIsPairOfBlocksThatSwapChangesTextIsFalseWhenOneSelectedNodeIsNotABlock);
