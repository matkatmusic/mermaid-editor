import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editorGraphParse.ts";
import { findChangedBlockIds } from "./changedBlocks.ts";

function getThreeBlocksInARow(): string[] {
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_D["D"]', "  B_A --> B_B", "  B_B --> B_C"];
}

function getLinesWithout(lines: string[], textToDrop: string): string[] {
    const keptLines: string[] = [];
    for (const line of lines) {
        const isDropped = line.includes(textToDrop);
        if (!isDropped)
            keptLines.push(line);
    }
    return keptLines;
}

function getChangedBlockIdsSorted(linesBefore: string[], linesAfter: string[]): string[] {
    const graphBefore = parseEditorGraph(linesBefore.join("\n")).graph;
    return findChangedBlockIds(graphBefore, linesAfter.join("\n")).sort();
}

function assertANewBlockBetweenTwoBlocksChangesTheNewBlockAndItsTwoNeighbors(): void {
    const linesBefore = getThreeBlocksInARow();
    const linesAfter = [...getLinesWithout(linesBefore, "B_B --> B_C"), '  B_NEW_1["New static block"]', "  B_B --> B_NEW_1", "  B_NEW_1 --> B_C"];
    assert.deepEqual(getChangedBlockIdsSorted(linesBefore, linesAfter), ["B_B", "B_C", "B_NEW_1"]);
}

function assertABlockThatGetsAnArrowIsAChangedBlock(): void {
    const linesBefore = getThreeBlocksInARow();
    const linesAfter = [...linesBefore, "  B_C --> B_D"];
    assert.deepEqual(getChangedBlockIdsSorted(linesBefore, linesAfter), ["B_C", "B_D"]);
}

function assertABlockThatLosesAnArrowIsAChangedBlock(): void {
    const linesBefore = getThreeBlocksInARow();
    const linesAfter = getLinesWithout(linesBefore, "B_B --> B_C");
    assert.deepEqual(getChangedBlockIdsSorted(linesBefore, linesAfter), ["B_B", "B_C"]);
}

function assertABlockThatTheActionRemovesIsAChangedBlock(): void {
    const linesBefore = getThreeBlocksInARow();
    const linesAfter = getLinesWithout(linesBefore, "B_D");
    assert.deepEqual(getChangedBlockIdsSorted(linesBefore, linesAfter), ["B_D"]);
}

function assertAnActionThatChangesNoArrowAndNoBlockChangesNoBlock(): void {
    const linesBefore = getThreeBlocksInARow();
    assert.deepEqual(getChangedBlockIdsSorted(linesBefore, linesBefore), []);
}

function assertAnArrowThatChangesOnlyItsTextKeepsItsTwoBlocksUnchanged(): void {
    const linesBefore = getThreeBlocksInARow();
    const linesAfter = [...getLinesWithout(linesBefore, "B_A --> B_B"), '  B_A -- "go" --> B_B'];
    assert.deepEqual(getChangedBlockIdsSorted(linesBefore, linesAfter), []);
}

function assertAResultThatPointsADecisionAtABlockStillGivesTheChangedBlocks(): void {
    // Step: the menu greys such an item, and its hover still marks the blocks that the action changes.
    const { graph } = parseEditorGraph('flowchart TD\n  Q_A{"A?"}\n  B_M["M"]');
    const changedBlockIds = findChangedBlockIds(graph, 'flowchart TD\n  Q_A{"A?"}\n  B_M["M"]\n  Q_A --> B_M');
    assert.deepEqual(changedBlockIds, ["Q_A", "B_M"]);
}

test("test_a_result_that_points_a_decision_at_a_block_still_gives_the_changed_blocks", assertAResultThatPointsADecisionAtABlockStillGivesTheChangedBlocks);
test("test_a_new_block_between_two_blocks_changes_the_new_block_and_its_two_neighbors",assertANewBlockBetweenTwoBlocksChangesTheNewBlockAndItsTwoNeighbors);
test("test_a_block_that_gets_an_arrow_is_a_changed_block", assertABlockThatGetsAnArrowIsAChangedBlock);
test("test_a_block_that_loses_an_arrow_is_a_changed_block", assertABlockThatLosesAnArrowIsAChangedBlock);
test("test_a_block_that_the_action_removes_is_a_changed_block", assertABlockThatTheActionRemovesIsAChangedBlock);
test("test_an_action_that_changes_no_arrow_and_no_block_changes_no_block", assertAnActionThatChangesNoArrowAndNoBlockChangesNoBlock);
test("test_an_arrow_that_changes_only_its_text_keeps_its_two_blocks_unchanged", assertAnArrowThatChangesOnlyItsTextKeepsItsTwoBlocksUnchanged);
