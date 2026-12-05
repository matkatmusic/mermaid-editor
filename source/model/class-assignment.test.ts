import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithAssignedClass } from "./class-assignment.ts";

function test_assert_giving_a_block_a_class_removes_its_class_mark() {
    assert.equal(buildSourceWithAssignedClass('  B_A:::red --> B_B:::red', 'B_A', 'blue'), '  B_A --> B_B:::red\nclass B_A blue');
}

test("test_giving_a_block_a_class_removes_its_class_mark", test_assert_giving_a_block_a_class_removes_its_class_mark);
