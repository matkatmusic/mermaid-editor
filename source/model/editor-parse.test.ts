import { test } from "node:test";
import assert from "node:assert/strict";
import { findNodeLineIndex, isBlockOrChoiceId, isDecisionId } from "./editor-parse.ts";

function assertDecisionIdStartsWithQAndIsNotChoice(): void {
    assert.equal(isDecisionId("Q_A"), true);
    assert.equal(isDecisionId("Q_CHOICE_1"), false);
}
function assertBlockIdAndChoiceIdAreBlockOrChoiceIds(): void {
    assert.equal(isBlockOrChoiceId("B_A"), true);
    assert.equal(isBlockOrChoiceId("Q_CHOICE_1"), true);
    assert.equal(isBlockOrChoiceId("Q_A"), false);
}
function assertFindNodeLineIndexGivesLineThatDeclaresId(): void {
    const lines = ["flowchart TD", '  B_A["a"]', "  B_A --> B_B", '  B_B["b"]'];
    assert.equal(findNodeLineIndex(lines, "B_B"), 3);
    assert.equal(findNodeLineIndex(lines, "B_Z"), -1);
}

test("test_a_decision_id_starts_with_q_and_is_not_a_choice", assertDecisionIdStartsWithQAndIsNotChoice);
test("test_a_block_id_and_a_choice_id_are_block_or_choice_ids", assertBlockIdAndChoiceIdAreBlockOrChoiceIds);
test("test_find_node_line_index_gives_the_line_that_declares_the_id", assertFindNodeLineIndexGivesLineThatDeclaresId);
