// Behavioral checks for diagram-classes.ts. Run alone: bun test ./scripts/create-mermaid/diagram-classes.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildClassLines } from "./diagram-classes.ts";

function test_buildClassLines_assignsEachBoxItsCategoryClass(): void {
    const boxLines = ['B_load["load()"]', 'B_go["go()"]', 'Q_ready{"if( ready )"}', 'Q_CHOICE_ready_Y["TRUE"]', 'Q_CHOICE_ready_N["FALSE"]'];
    const lines = buildClassLines(boxLines, new Set(["B_load"]), "B_f_ts");
    assert.deepEqual(lines.slice(6), [
        "class B_f_ts fileRoot",
        "class B_load funcDecl",
        "class Q_ready decision",
        "class B_go expression",
        "class Q_CHOICE_ready_Y trueBranch",
        "class Q_CHOICE_ready_N falseBranch",
    ]);
}

function test_buildClassLines_skipsClassAssignmentForEmptyCategories(): void {
    const lines = buildClassLines([], new Set(), "B_f_ts");
    assert.deepEqual(lines.slice(6), ["class B_f_ts fileRoot"]);
}

test("test_buildClassLines_assignsEachBoxItsCategoryClass", test_buildClassLines_assignsEachBoxItsCategoryClass);
test("test_buildClassLines_skipsClassAssignmentForEmptyCategories", test_buildClassLines_skipsClassAssignmentForEmptyCategories);
