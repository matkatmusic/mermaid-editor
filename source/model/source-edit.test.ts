import { test } from "node:test";
import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";

import { parseEditorGraph } from "./editor-graph-parse.ts";
import { buildSourceWithNodesRemoved } from "./source-edit-nodes-removed.ts";
// import { buildChoicesRemovedSource, buildSourceWithLinesReplaced, removeOutgoing } from "./source-edit.ts";
// import { buildChoicesRemovedSource, buildSourceWithLinesReplaced, removeOutgoing, replaceOutgoing } from "./source-edit.ts";
import { buildChoicesRemovedSource } from "./source-edit-remove-question.ts";
import { buildLeadingStaticAddedSource } from "./source-edit-insert-before.ts";
import { buildSourceWithLinesReplaced } from "./source-edit-lines-replaced.ts";
import { removeOutgoing, replaceOutgoing } from "./source-edit-outgoing.ts";

// const source = readFileSync(join(import.meta.dirname, "source-edit.ts"), "utf8");

// Obsolete: a note is now linked to a block by the id in the note line, not by its position.
// test("test_source_edit_drops_note_lines_above_a_removed_declaration", () => {
//   const { graph } = parseEditorGraph('flowchart TD\n  %% ==note==: a\n  B_A["A"]\n  B_B["B"]');
//   assert.equal(buildSourceWithLinesReplaced(graph, new Set([2]), []), 'flowchart TD\n  B_B["B"]');
// });

function getChoiceDeclarations() {
    return 'flowchart TD\n  Q1{"one"}\n  Q_CHOICE1["yes"]\n  Q2{"two"}\n  Q3{"three"}';
}

function getBlocksAndSubgraph() {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  subgraph group\n    B_In["In"]\n  end';
}

function test_removeBlockRemovesOnlyItsPropsLine() {
    const { graph } = parseEditorGraph('flowchart TD\n  %% ==props==: {"blockId":"B_B","note":"for b"}\n  B_A["A"]\n  B_B["B"]\n  %% ==props==: {"blockId":"B_A","note":"for a"}');
    assert.equal(buildSourceWithLinesReplaced(graph, new Set([2]), []), 'flowchart TD\n  %% ==props==: {"blockId":"B_B","note":"for b"}\n  B_B["B"]');
}

function test_replaceBlockKeepsPropsLineOfBlockDeclaredAgain() {
    const { graph } = parseEditorGraph('flowchart TD\n  %% ==props==: {"blockId":"B_A","note":"for a"}\n  B_A["A"]');
    assert.equal(buildSourceWithLinesReplaced(graph, new Set([2]), ['  B_A["New"]']), 'flowchart TD\n  %% ==props==: {"blockId":"B_A","note":"for a"}\n  B_A["New"]');
}

function test_removeOutgoingKeepsIncomingEdgeOnItsOwnLine() {
    // Scenario: the incoming and outgoing edges of the choice are on separate lines; only the outgoing line goes.
    const declarations = getChoiceDeclarations();
    const { graph } = parseEditorGraph(`${declarations}\n  Q1 --> Q_CHOICE1\n  Q_CHOICE1 --> Q2`);
    assert.equal(removeOutgoing("Q_CHOICE1", graph), `${declarations}\n  Q1 --> Q_CHOICE1`);
}

function test_removeOutgoingKeepsIncomingEdgeOfChainedLine() {
    // Scenario: `Q1 --> Q_CHOICE1 --> Q2` is one line; only the Q_CHOICE1 --> Q2 segment goes.
    const declarations = getChoiceDeclarations();
    const { graph } = parseEditorGraph(`${declarations}\n  Q1 --> Q_CHOICE1 --> Q2`);
    assert.equal(removeOutgoing("Q_CHOICE1", graph), `${declarations}\n  Q1 --> Q_CHOICE1`);
}

function test_removeOutgoingKeepsLaterSegmentsOfChainedLine() {
    // Scenario: `Q_CHOICE1 --> Q2 --> Q3`; the Q2 --> Q3 segment stays.
    const declarations = getChoiceDeclarations();
    const { graph } = parseEditorGraph(`${declarations}\n  Q_CHOICE1 --> Q2 --> Q3`);
    assert.equal(removeOutgoing("Q_CHOICE1", graph), `${declarations}\n  Q2 --> Q3`);
}

function test_removeOutgoingKeepsLabelOfKeptChainedSegment() {
    // Scenario: a labeled segment that stays on the chained line keeps its label.
    const declarations = getChoiceDeclarations();
    const { graph } = parseEditorGraph(`${declarations}\n  Q1 -- "why" --> Q_CHOICE1 --> Q2`);
    assert.equal(removeOutgoing("Q_CHOICE1", graph), `${declarations}\n  Q1 -- "why" --> Q_CHOICE1`);
}

function test_removeChoicesRemovesEachChoiceBlockAndItsEdges() {
    // Scenario: Q1 leads to a choice; the choice block and both edge lines go, and Q2 stays.
    const { graph } = parseEditorGraph(`${getChoiceDeclarations()}\n  Q1 --> Q_CHOICE1\n  Q_CHOICE1 --> Q2`);
    assert.equal(buildChoicesRemovedSource(graph, "Q1"), 'flowchart TD\n  Q1{"one"}\n  Q2{"two"}\n  Q3{"three"}');
}

function test_removeChoicesKeepsTargetThatIsNotChoice() {
    // Scenario: Q1 leads straight to a question; only the edge line goes.
    const declarations = getChoiceDeclarations();
    const { graph } = parseEditorGraph(`${declarations}\n  Q1 --> Q2`);
    assert.equal(buildChoicesRemovedSource(graph, "Q1"), declarations);
}

function test_removeNodesRemovesEachNamedBlockFromSourceText() {
    // Scenario: two of three lone blocks are named; only the third block stays.
    assert.equal(buildSourceWithNodesRemoved('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]', ["B_A", "B_B"]), 'flowchart TD\n  B_C["C"]');
}

function test_removeNodesSkipsNodeThatIsNotInSource() {
    // Scenario: the id names no node, so the source text comes back unchanged.
    assert.equal(buildSourceWithNodesRemoved('flowchart TD\n  B_A["A"]', ["B_B"]), 'flowchart TD\n  B_A["A"]');
}

function test_removeBlockWithArrowToSubgraphLeavesNoLineWithItsId() {
    const blocksAndSubgraph = getBlocksAndSubgraph();
    assert.equal(buildSourceWithNodesRemoved(`${blocksAndSubgraph}\n  B_A --> group`, ["B_A"]), 'flowchart TD\n  B_B["B"]\n  subgraph group\n    B_In["In"]\n  end');
}

function test_removeMiddleBlockConnectsBlockBeforeItToSubgraph() {
    const source = buildSourceWithNodesRemoved(`${getBlocksAndSubgraph()}\n  B_A --> B_B\n  B_B --> group`, ["B_B"]);
    assert.equal(source, 'flowchart TD\n  B_A["A"]\n  subgraph group\n    B_In["In"]\n  end\n  B_A --> group');
}

function test_replaceOutgoingChangesDestinationOfArrowToSubgraph() {
    const blocksAndSubgraph = getBlocksAndSubgraph();
    const { graph } = parseEditorGraph(`${blocksAndSubgraph}\n  B_A --> group`);
    assert.equal(replaceOutgoing("B_A", "B_B", graph), `${blocksAndSubgraph}\n  B_A --> B_B`);
}

function test_addLeadingBlockAddsNewBlockAndArrowAndKeepsEveryOldLine() {
    const oldLines = ['flowchart TD', '  B_NEW_1["Old"]', '  B_A["A"] -- "yes" --> B_B["B"] --> B_C["C"]'];
    const classLines = ['  classDef red fill:#ff0000', '  class B_B red'];
    const { graph } = parseEditorGraph([...oldLines, ...classLines].join("\n"));
    assert.equal(buildLeadingStaticAddedSource(graph, "B_B"), [...oldLines, '  B_NEW_2["New static block"]', '  B_NEW_2 --> B_B', ...classLines].join("\n"));
}

test("test_removing_a_block_removes_only_its_props_line", test_removeBlockRemovesOnlyItsPropsLine);
test("test_source_edit_keeps_the_props_line_of_a_block_that_is_declared_again", test_replaceBlockKeepsPropsLineOfBlockDeclaredAgain);
test("test_remove_outgoing_keeps_the_incoming_edge_on_its_own_line", test_removeOutgoingKeepsIncomingEdgeOnItsOwnLine);
test("test_remove_outgoing_keeps_the_incoming_edge_of_a_chained_line", test_removeOutgoingKeepsIncomingEdgeOfChainedLine);
test("test_remove_outgoing_keeps_the_later_segments_of_a_chained_line", test_removeOutgoingKeepsLaterSegmentsOfChainedLine);
test("test_remove_outgoing_keeps_the_label_of_a_kept_chained_segment", test_removeOutgoingKeepsLabelOfKeptChainedSegment);
test("test_removing_choices_removes_each_choice_block_and_its_edges", test_removeChoicesRemovesEachChoiceBlockAndItsEdges);
test("test_removing_choices_keeps_a_target_that_is_not_a_choice", test_removeChoicesKeepsTargetThatIsNotChoice);
test("test_removing_nodes_removes_each_named_block_from_the_source_text", test_removeNodesRemovesEachNamedBlockFromSourceText);
test("test_removing_nodes_skips_a_node_that_is_not_in_the_source", test_removeNodesSkipsNodeThatIsNotInSource);
test("test_removing_a_block_with_an_arrow_to_a_subgraph_leaves_no_line_with_its_id", test_removeBlockWithArrowToSubgraphLeavesNoLineWithItsId);
test("test_removing_a_middle_block_connects_the_block_before_it_to_the_subgraph", test_removeMiddleBlockConnectsBlockBeforeItToSubgraph);
test("test_changing_the_destination_of_a_block_replaces_its_arrow_to_a_subgraph", test_replaceOutgoingChangesDestinationOfArrowToSubgraph);
test("test_adding_a_leading_block_adds_a_new_block_and_its_arrow_and_keeps_every_old_line", test_addLeadingBlockAddsNewBlockAndArrowAndKeepsEveryOldLine);

// Disabled for task #127: tests that only check source text are not wanted.
// test("test_source_edit_builds_a_choice_id_from_the_question_id", () => {
//   assert.ok(source.includes("return `Q_CHOICE_${questionId.replace(/^Q_/, '')}_${suffix}`;"));
// });
