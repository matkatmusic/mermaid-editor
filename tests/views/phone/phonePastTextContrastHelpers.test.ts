import { test } from "node:test";
import assert from "node:assert/strict";
import { getDiagramWithColoredBlocks } from "./phonePastTextContrastHelpers.ts";

function assertEachColoredNodeUsesADeclaredClass() {
    // Scenario: each class line names a class that has a classDef line.
    const text = getDiagramWithColoredBlocks();
    const declaredClasses: string[] = [];
    for (const declaredMatch of text.matchAll(/classDef (\w+)/g)) {
        declaredClasses.push(declaredMatch[1]);
    }
    const usedClasses: string[] = [];
    for (const usedMatch of text.matchAll(/ class \w+ (\w+)/g)) {
        usedClasses.push(usedMatch[1]);
    }
    assert.deepEqual(usedClasses, declaredClasses);
}

function assertDiagramTextEndsWithANewLine() {
    const text = getDiagramWithColoredBlocks();
    assert.ok(text.startsWith("flowchart TD\n"), text);
    assert.ok(text.endsWith("\n"), text);
}

test("test_each_colored_node_of_the_past_text_diagram_uses_a_declared_class", assertEachColoredNodeUsesADeclaredClass);
test("test_the_past_text_diagram_is_a_flowchart_that_ends_with_a_new_line", assertDiagramTextEndsWithANewLine);
