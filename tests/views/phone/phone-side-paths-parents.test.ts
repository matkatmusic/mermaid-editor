import { test } from "node:test";
import assert from "node:assert/strict";
import type { Edge } from "../../../source/model/editor-types.ts";
import { listSideParentIds } from "../../../source/model/phone-side-paths.ts";

function assertNoMainPathParentsWithCommonAncestorGetNoBadge(): void {
    const edges: Edge[] = [["Q", "YES"], ["Q", "NO"], ["YES", "X"], ["NO", "X"], ["SIDE", "X"]];
    assert.deepEqual(listSideParentIds("X", undefined, edges), ["SIDE"]);
}

function assertLoopFromBelowNodeToMainPathKeepsSideBadge(): void {
    const edges: Edge[] = [["A", "X"], ["SIDE", "X"], ["X", "A"]];
    assert.deepEqual(listSideParentIds("X", "A", edges), ["SIDE"]);
}

function assertParentFromNodeItselfGetsNoBadge(): void {
    const edges: Edge[] = [["A", "X"], ["X", "BACK"], ["BACK", "X"]];
    assert.deepEqual(listSideParentIds("X", "A", edges), []);
}

test("test_with_no_main_path_parents_with_a_common_ancestor_get_no_badge", assertNoMainPathParentsWithCommonAncestorGetNoBadge);

test("test_a_loop_from_below_the_node_to_the_main_path_keeps_the_side_badge", assertLoopFromBelowNodeToMainPathKeepsSideBadge);

test("test_a_parent_that_comes_from_the_node_itself_gets_no_badge", assertParentFromNodeItselfGetsNoBadge);
