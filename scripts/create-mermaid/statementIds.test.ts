// Behavioral checks for statementIds.ts. Run alone: bun test ./scripts/create-mermaid/statementIds.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeBaseId, convertLabelToEscapedText } from "./statementIds.ts";

function test_computeBaseId_turnsAssignmentIntoUnderscoreWords(): void {
    // Scenario: identifiers and the equals sign become words; the const keyword is dropped.
    assert.equal(computeBaseId("const raw = read(path);"), "raw_equals_read_path");
}
test("test_computeBaseId_turnsAssignmentIntoUnderscoreWords", test_computeBaseId_turnsAssignmentIntoUnderscoreWords);

function test_computeBaseId_keepsReturnOfAndStringValue(): void {
    assert.equal(computeBaseId("return \"a b\" in x"), "return_a_b_in_x");
}
test("test_computeBaseId_keepsReturnOfAndStringValue", test_computeBaseId_keepsReturnOfAndStringValue);

function test_convertLabelToEscapedText_escapesQuotesAndBackslashesAndCollapsesWhitespace(): void {
    assert.equal(convertLabelToEscapedText('say "hi"\\\n  now'), "say #quot;hi#quot;#92; now");
}
test("test_convertLabelToEscapedText_escapesQuotesAndBackslashesAndCollapsesWhitespace", test_convertLabelToEscapedText_escapesQuotesAndBackslashesAndCollapsesWhitespace);
