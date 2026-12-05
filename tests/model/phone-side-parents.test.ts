import { test } from "node:test";
import assert from "node:assert/strict";
import type { Edge } from "../../source/model/editor-types.ts";
import { listSideParentIds } from "../../source/model/phone-side-paths.ts";

function assertPathThroughQuestionLeftOutByPreviewGetsNoBadge(): void {
    // A preview of the phone shows C1 and then X: the one-choice question Q2 between them has no row.
    const edges: Edge[] = [["C1", "Q2"], ["Q2", "C2"], ["C2", "X"], ["SIDE", "X"]];
    assert.deepEqual(listSideParentIds("X", "C1", edges), ["SIDE"]);
}

test("test_the_path_through_a_question_that_a_preview_leaves_out_gets_no_badge", assertPathThroughQuestionLeftOutByPreviewGetsNoBadge);
