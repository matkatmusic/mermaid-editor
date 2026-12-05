import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editor-graph-parse.ts";
import { buildSourceWithLinesReplaced } from "./source-edit-lines-replaced.ts";

function getThreeBlocks() {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]';
}

function getClassDef() {
    return "  classDef Action fill:#fc00ff,stroke:#000000";
}

function buildSourceWithNodesDeleted(source: string, ids: string[]) {
    const { graph } = parseEditorGraph(source);
    const removedLineIndexes = new Set<number>();
    for (const id of ids) {
        removedLineIndexes.add(graph.nodes.get(id)!.lineIndex);
    }
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, []);
}

function assertDeletedNodeIsTakenOutOfTheMiddleOfAClassLine() {
    // Scenario: `class B_A,B_B,B_C Action`; B_B is deleted.
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n${getClassDef()}\n  class B_A,B_B,B_C Action`, ["B_B"]);
    assert.equal(result, `flowchart TD\n  B_A["A"]\n  B_C["C"]\n${getClassDef()}\n  class B_A,B_C Action`);
}

function assertLineThatHoldsOnlyTheNameOfADeletedNodeIsRemoved() {
    // A line with only a block name draws the block again.
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n  B_B\n  B_C;`, ["B_B"]);
    assert.equal(result, 'flowchart TD\n  B_A["A"]\n  B_C["C"]\n  B_C;');
}

function assertDeletedNodeIsTakenOutOfTheStartOfAClassLine() {
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n${getClassDef()}\n  class B_A,B_B,B_C Action`, ["B_A"]);
    assert.ok(result.endsWith("\n  class B_B,B_C Action"), result);
}

function assertDeletedNodeIsTakenOutOfTheEndOfAClassLine() {
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n${getClassDef()}\n  class B_A,B_B,B_C Action`, ["B_C"]);
    assert.ok(result.endsWith("\n  class B_A,B_B Action"), result);
}

function assertClassLineGoesAwayWhenItsOnlyNodeIsDeleted() {
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n${getClassDef()}\n  class B_B Action\n  class B_A,B_C Question`, ["B_B"]);
    assert.equal(result, `flowchart TD\n  B_A["A"]\n  B_C["C"]\n${getClassDef()}\n  class B_A,B_C Question`);
}

function assertDeletedNodeIsTakenOutOfEveryClassLineThatNamesIt() {
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n${getClassDef()}\n  class B_A,B_B Action\n  class B_B,B_C Question`, ["B_B"]);
    assert.ok(result.endsWith("\n  class B_A Action\n  class B_C Question"), result);
}

function assertNodeWhoseIdOnlyStartsWithTheDeletedIdKeepsItsClass() {
    // Scenario: B_A is deleted; B_AB stays.
    const result = buildSourceWithNodesDeleted('flowchart TD\n  B_A["A"]\n  B_AB["AB"]\n  class B_A,B_AB Action', ["B_A"]);
    assert.ok(result.endsWith("\n  class B_AB Action"), result);
}

function assertTwoDeletedNodesAreBothTakenOutOfTheClassLinesInOneEdit() {
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n${getClassDef()}\n  class B_A,B_B,B_C Action`, ["B_A", "B_C"]);
    assert.ok(result.endsWith("\n  class B_B Action"), result);
}

function assertClassDefLinesAreNeverChangedByADelete() {
    // Scenario: a classDef line that mentions a deleted id as text stays as it is.
    const classDefMentioningId = "  classDef B_B fill:#ffffff,stroke:#000000";
    const result = buildSourceWithNodesDeleted(`${getThreeBlocks()}\n${classDefMentioningId}\n  class B_A,B_B Action`, ["B_B"]);
    assert.ok(result.includes(`\n${classDefMentioningId}\n`), result);
}

function assertNodeDeclaredInlineOnARemovedEdgeLineAndDeclaredAgainKeepsItsSizeLine() {
    // Scenario: `B_A --> B_X["x"]` is removed, B_X is declared again, so its size line stays.
    const { graph } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_A --> B_X["x"]\n%% ==props==: {"blockId":"B_X","width":300,"height":100}');
    const result = buildSourceWithLinesReplaced(graph, new Set([2]), ['  B_X["x"]']);
    assert.equal(result, 'flowchart TD\n  B_A["A"]\n%% ==props==: {"blockId":"B_X","width":300,"height":100}\n  B_X["x"]');
}

function assertReallyDeletedNodeStillLosesItsSizeLine() {
    const result = buildSourceWithNodesDeleted('flowchart TD\n  B_A["A"]\n  B_B["B"]\n%% ==props==: {"blockId":"B_B","width":300,"height":100}\n%% ==props==: {"blockId":"B_A","width":200,"height":80}', ["B_B"]);
    assert.equal(result, 'flowchart TD\n  B_A["A"]\n%% ==props==: {"blockId":"B_A","width":200,"height":80}');
}

function assertNodeDeclaredInlineOnARemovedEdgeLineAndDeclaredAgainKeepsItsClass() {
    // Scenario: `B_A --> B_X["x"]` is removed, B_X is declared again on its own line, so it stays.
    const { graph } = parseEditorGraph('flowchart TD\n  B_A["A"]\n  B_A --> B_X["x"]\n  class B_A,B_X Action');
    const result = buildSourceWithLinesReplaced(graph, new Set([2]), ['  B_X["x"]']);
    assert.ok(result.endsWith("\n  class B_A,B_X Action"), result);
}

test("test_deleted_node_is_taken_out_of_the_middle_of_a_class_line", assertDeletedNodeIsTakenOutOfTheMiddleOfAClassLine);
test("test_a_line_that_holds_only_the_name_of_a_deleted_node_is_removed", assertLineThatHoldsOnlyTheNameOfADeletedNodeIsRemoved);
test("test_deleted_node_is_taken_out_of_the_start_of_a_class_line", assertDeletedNodeIsTakenOutOfTheStartOfAClassLine);
test("test_deleted_node_is_taken_out_of_the_end_of_a_class_line", assertDeletedNodeIsTakenOutOfTheEndOfAClassLine);
test("test_class_line_goes_away_when_its_only_node_is_deleted", assertClassLineGoesAwayWhenItsOnlyNodeIsDeleted);
test("test_deleted_node_is_taken_out_of_every_class_line_that_names_it", assertDeletedNodeIsTakenOutOfEveryClassLineThatNamesIt);
test("test_node_whose_id_only_starts_with_the_deleted_id_keeps_its_class", assertNodeWhoseIdOnlyStartsWithTheDeletedIdKeepsItsClass);
test("test_two_deleted_nodes_are_both_taken_out_of_the_class_lines_in_one_edit", assertTwoDeletedNodesAreBothTakenOutOfTheClassLinesInOneEdit);
test("test_class_def_lines_are_never_changed_by_a_delete", assertClassDefLinesAreNeverChangedByADelete);
test("test_node_declared_inline_on_a_removed_edge_line_and_declared_again_keeps_its_size_line", assertNodeDeclaredInlineOnARemovedEdgeLineAndDeclaredAgainKeepsItsSizeLine);
test("test_really_deleted_node_still_loses_its_size_line", assertReallyDeletedNodeStillLosesItsSizeLine);
test("test_node_declared_inline_on_a_removed_edge_line_and_declared_again_keeps_its_class", assertNodeDeclaredInlineOnARemovedEdgeLineAndDeclaredAgainKeepsItsClass);
