/* eslint-disable check-file/filename-naming-convention -- a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../source/model/editorGraphParse.ts";
import { findChangedBlockIds } from "../../source/model/changedBlocks.ts";

function getThreeBlocksInARow(): string[] {
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_D["D"]', "  B_A --> B_B", "  B_B --> B_C"];
}

function parseLines(lines: string[]) {
    return parseEditorGraph(lines.join("\n")).graph;
}

function filterOutLinesEqualTo(lines: string[], unwantedLine: string): string[] {
    const keptLines: string[] = [];
    for (const line of lines) {
        const isUnwanted = line === unwantedLine;
        if (!isUnwanted) {
            keptLines.push(line);
        }
    }
    return keptLines;
}

function filterOutLinesContaining(lines: string[], unwantedText: string): string[] {
    const keptLines: string[] = [];
    for (const line of lines) {
        const isUnwanted = line.includes(unwantedText);
        if (!isUnwanted) {
            keptLines.push(line);
        }
    }
    return keptLines;
}

function replaceLine(lines: string[], oldLine: string, newLine: string): string[] {
    const replacedLines: string[] = [];
    for (const line of lines) {
        const isOldLine = line === oldLine;
        if (isOldLine) {
            replacedLines.push(newLine);
        }
        else {
            replacedLines.push(line);
        }
    }
    return replacedLines;
}

function assertBlockWithSameArrowsIsNotChanged() {
    // Scenario: a new block goes between B_B and B_C; B_A and the lone B_D keep their arrows.
    const threeBlocksInARow = getThreeBlocksInARow();
    const graphBefore = parseLines(threeBlocksInARow);
    const linesAfter = filterOutLinesEqualTo(threeBlocksInARow, "  B_B --> B_C");
    const sourceAfter = [...linesAfter, '  B_NEW_1["New static block"]', "  B_B --> B_NEW_1", "  B_NEW_1 --> B_C"].join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter).sort(), ["B_B", "B_C", "B_NEW_1"]);
}

function assertBlockThatGetsArrowIsChanged() {
    const threeBlocksInARow = getThreeBlocksInARow();
    const graphBefore = parseLines(threeBlocksInARow);
    const sourceAfter = [...threeBlocksInARow, "  B_C --> B_D"].join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter).sort(), ["B_C", "B_D"]);
}

function assertBlockThatLosesArrowIsChanged() {
    const threeBlocksInARow = getThreeBlocksInARow();
    const graphBefore = parseLines(threeBlocksInARow);
    const sourceAfter = filterOutLinesEqualTo(threeBlocksInARow, "  B_B --> B_C").join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter).sort(), ["B_B", "B_C"]);
}

function assertRemovedBlockIsChanged() {
    const threeBlocksInARow = getThreeBlocksInARow();
    const graphBefore = parseLines(threeBlocksInARow);
    const sourceAfter = filterOutLinesContaining(threeBlocksInARow, "B_D").join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter), ["B_D"]);
}

function assertNoChangeChangesNoBlock() {
    const threeBlocksInARow = getThreeBlocksInARow();
    const graphBefore = parseLines(threeBlocksInARow);
    assert.deepEqual(findChangedBlockIds(graphBefore, threeBlocksInARow.join("\n")), []);
}

function assertArrowTextChangeKeepsBlocksUnchanged() {
    const threeBlocksInARow = getThreeBlocksInARow();
    const graphBefore = parseLines(threeBlocksInARow);
    const sourceAfter = replaceLine(threeBlocksInARow, "  B_A --> B_B", '  B_A -- "go" --> B_B').join("\n");
    assert.deepEqual(findChangedBlockIds(graphBefore, sourceAfter), []);
}

test("test_a_block_whose_arrows_stay_the_same_is_not_a_changed_block", assertBlockWithSameArrowsIsNotChanged);
test("test_a_block_that_gets_an_arrow_is_a_changed_block", assertBlockThatGetsArrowIsChanged);
test("test_a_block_that_loses_an_arrow_is_a_changed_block", assertBlockThatLosesArrowIsChanged);
test("test_a_block_that_the_action_removes_is_a_changed_block", assertRemovedBlockIsChanged);
test("test_an_action_that_changes_no_arrow_and_no_block_changes_no_block", assertNoChangeChangesNoBlock);
test("test_an_arrow_that_changes_only_its_text_keeps_its_two_blocks_unchanged", assertArrowTextChangeKeepsBlocksUnchanged);
