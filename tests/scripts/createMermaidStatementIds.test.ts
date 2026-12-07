// Behavioral checks for scripts/create-mermaid/statementIds.ts. Run alone: bun test ./tests/scripts/create-mermaid-statement-ids.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeOppositeCondition } from "../../scripts/create-mermaid/oppositeCondition.ts";
import { computeBaseId, convertLabelToEscapedText } from "../../scripts/create-mermaid/statementIds.ts";

function test_computeBaseId_turnsAssignmentIntoUnderscoreWords() {
    // Scenario: identifiers and the equals sign become words; the const keyword is dropped.
    assert.equal(computeBaseId("const raw = read(path);"), "raw_equals_read_path");
}
test("test_computeBaseId_turnsAssignmentIntoUnderscoreWords", test_computeBaseId_turnsAssignmentIntoUnderscoreWords);

function test_computeOppositeCondition_removesLeadingNot() {
    assert.equal(computeOppositeCondition("!ready"), "ready");
}
test("test_computeOppositeCondition_removesLeadingNot", test_computeOppositeCondition_removesLeadingNot);

function test_computeOppositeCondition_swapsComparisonOperator() {
    assert.equal(computeOppositeCondition("index < total"), "index >= total");
}
test("test_computeOppositeCondition_swapsComparisonOperator", test_computeOppositeCondition_swapsComparisonOperator);

function test_computeOppositeCondition_wrapsPlainConditionInNot() {
    assert.equal(computeOppositeCondition("ready"), "!(ready)");
}
test("test_computeOppositeCondition_wrapsPlainConditionInNot", test_computeOppositeCondition_wrapsPlainConditionInNot);

function test_convertEscapeLabel_escapesQuotesAndBackslashesAndCollapsesWhitespace() {
    assert.equal(convertLabelToEscapedText('say "hi"\\\n  now'), "say #quot;hi#quot;#92; now");
}
test("test_escapeLabel_escapesQuotesAndBackslashesAndCollapsesWhitespace", test_convertEscapeLabel_escapesQuotesAndBackslashesAndCollapsesWhitespace);
