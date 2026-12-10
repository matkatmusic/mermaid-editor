import { test } from "node:test";
import assert from "node:assert/strict";
import { computeOppositeCondition } from "./oppositeCondition.ts";

function test_computeOppositeCondition_removesLeadingNot(): void {
    assert.equal(computeOppositeCondition("!ready"), "ready");
}

function test_computeOppositeCondition_swapsComparisonOperator(): void {
    assert.equal(computeOppositeCondition("index < total"), "index >= total");
}

function test_computeOppositeCondition_wrapsPlainConditionInNot(): void {
    assert.equal(computeOppositeCondition("ready"), "!(ready)");
}

test("test_computeOppositeCondition_removesLeadingNot", test_computeOppositeCondition_removesLeadingNot);

test("test_computeOppositeCondition_swapsComparisonOperator", test_computeOppositeCondition_swapsComparisonOperator);

test("test_computeOppositeCondition_wrapsPlainConditionInNot", test_computeOppositeCondition_wrapsPlainConditionInNot);
