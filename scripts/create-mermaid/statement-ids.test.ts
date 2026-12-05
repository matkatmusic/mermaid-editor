// Behavioral checks for statement-ids.ts. Run alone: bun test ./scripts/create-mermaid/statement-ids.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeBaseId, computeOppositeCondition, convertLabelToEscapedText } from "./statement-ids.ts";

test("test_computeBaseId_turnsAssignmentIntoUnderscoreWords", () => {
    // Scenario: identifiers and the equals sign become words; the const keyword is dropped.
    assert.equal(computeBaseId("const raw = read(path);"), "raw_equals_read_path");
});

test("test_computeBaseId_keepsReturnOfAndStringValue", () => {
    assert.equal(computeBaseId("return \"a b\" in x"), "return_a_b_in_x");
});

test("test_computeOppositeCondition_removesLeadingNot", () => {
    assert.equal(computeOppositeCondition("!ready"), "ready");
});

test("test_computeOppositeCondition_swapsComparisonOperator", () => {
    assert.equal(computeOppositeCondition("index < total"), "index >= total");
});

test("test_computeOppositeCondition_wrapsPlainConditionInNot", () => {
    assert.equal(computeOppositeCondition("ready"), "!(ready)");
});

test("test_escapeLabel_escapesQuotesAndBackslashesAndCollapsesWhitespace", () => {
    assert.equal(convertLabelToEscapedText('say "hi"\\\n  now'), "say #quot;hi#quot;#92; now");
});
