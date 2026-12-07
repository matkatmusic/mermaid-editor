import { test } from "node:test";
import assert from "node:assert/strict";
import { getParseErrorSource, getTallCommentSource } from "./search-not-in-diagram-popup-helpers.ts";

function countLinesMatching(lines: string[], pattern: RegExp): number {
    let numberOfMatchingLines = 0;
    for (const line of lines) {
        const lineMatches = pattern.test(line);
        if (lineMatches) {
            numberOfMatchingLines++;
        }
    }
    return numberOfMatchingLines;
}

function assertTallSourceHasSixtyBlocksAndFiftyNineArrows(): void {
    // Action: split the tall source into lines.
    const lines = getTallCommentSource().split("\n");
    // Check: there are 60 block lines and 59 arrow lines.
    assert.equal(countLinesMatching(lines, /^ {2}B_N\d+\["step \d+"\]$/), 60);
    assert.equal(countLinesMatching(lines, /^ {2}B_N\d+ --> B_N\d+$/), 59);
}

function assertTallSourceNamesLastBlockInCommentAndPropsLines(): void {
    // Action: split the tall source into lines.
    const lines = getTallCommentSource().split("\n");
    // Check: the second line is the comment arrow line, and the last line is the props line.
    assert.equal(lines[1], '  %% B_N0 --> B_N59');
    assert.equal(lines[lines.length - 1], '  %% ==props==: {"blockId":"B_N59","note":"noteword"}');
}

function assertParseErrorSourceUsesUndeclaredIdsOnArrowLine(): void {
    // Action: split the parse error source into lines.
    const lines = getParseErrorSource().split("\n");
    // Check: the arrow line is there and no block is declared.
    assert.ok(lines.includes('  B_A --> B_B'));
    assert.equal(countLinesMatching(lines, /\["/), 0);
}

test('test_tall_comment_source_has_60_blocks_and_59_arrows', assertTallSourceHasSixtyBlocksAndFiftyNineArrows);
test('test_tall_comment_source_names_the_last_block_in_a_comment_and_a_props_line', assertTallSourceNamesLastBlockInCommentAndPropsLines);
test('test_parse_error_source_uses_undeclared_ids_on_the_arrow_line', assertParseErrorSourceUsesUndeclaredIdsOnArrowLine);
