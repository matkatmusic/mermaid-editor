import { test } from "node:test";
import assert from "node:assert/strict";

import { NotInDiagramReason, findNoBlockReason } from "./not-in-diagram-reason.ts";
import { findSourceMatches } from "./sourceSearch.ts";

// One line of each kind that names no block.
function getNoBlockSource() {
    return [
        'flowchart TD',
        '    %% commentword',
        '    subgraph groupword["Group"]',
        '    end',
        '    class B_A classword',
        '    classDef defword fill:#ffffff',
        '    style B_A fill:#styleword',
    ].join('\n');
}

function findReasonForWord(word: string) {
    const noBlockSource = getNoBlockSource();
    const [match] = findSourceMatches(noBlockSource, word);
    return findNoBlockReason(noBlockSource, match);
}

function test_find_no_block_reason_names_a_comment_line() {
    assert.equal(findReasonForWord('commentword'), NotInDiagramReason.Comment);
}
test("test_find_no_block_reason_names_a_comment_line", test_find_no_block_reason_names_a_comment_line);

function test_find_no_block_reason_names_a_class_line() {
    assert.equal(findReasonForWord('classword'), NotInDiagramReason.ClassLine);
}
test("test_find_no_block_reason_names_a_class_line", test_find_no_block_reason_names_a_class_line);

function test_find_no_block_reason_names_a_classDef_line_as_a_class_line() {
    assert.equal(findReasonForWord('defword'), NotInDiagramReason.ClassLine);
}
test("test_find_no_block_reason_names_a_classDef_line_as_a_class_line", test_find_no_block_reason_names_a_classDef_line_as_a_class_line);

function test_find_no_block_reason_names_a_style_line() {
    assert.equal(findReasonForWord('styleword'), NotInDiagramReason.StyleLine);
}
test("test_find_no_block_reason_names_a_style_line", test_find_no_block_reason_names_a_style_line);

function test_find_no_block_reason_names_a_subgraph_line() {
    assert.equal(findReasonForWord('groupword'), NotInDiagramReason.SubgraphLine);
}
test("test_find_no_block_reason_names_a_subgraph_line", test_find_no_block_reason_names_a_subgraph_line);

function test_find_no_block_reason_names_any_other_line_as_not_a_block() {
    assert.equal(findReasonForWord('flowchart'), NotInDiagramReason.NotABlock);
}
test("test_find_no_block_reason_names_any_other_line_as_not_a_block", test_find_no_block_reason_names_any_other_line_as_not_a_block);
