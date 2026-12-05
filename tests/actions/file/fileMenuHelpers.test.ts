import { test } from "node:test";
import assert from "node:assert/strict";
import { getNewDocumentSource } from "./fileMenuHelpers.ts";

function getNewDocumentSourceAssertions(): void {
    const lines = getNewDocumentSource().split("\n");
    assert.equal(lines[0], "flowchart TD");
    assert.equal(lines[1], "  B_NEW[New idea]");
    let classDefCount = 0;
    for (const line of lines) {
        const isClassDefLine = line.startsWith("  classDef ");
        if (isClassDefLine) {
            classDefCount += 1;
        }
    }
    assert.equal(classDefCount, 8);
}

test("test_getNewDocumentSource_has_one_block_and_eight_default_classes", getNewDocumentSourceAssertions);
