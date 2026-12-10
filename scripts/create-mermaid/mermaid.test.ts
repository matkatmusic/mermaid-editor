// Behavioral checks for mermaid.ts. Run alone: bun test ./scripts/create-mermaid/mermaid.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateMermaidForFile } from "./mermaid.ts";

function test_buildDiagramChainsTopLevelStatementsFromTheFileBox(): void {
    // Scenario: a script with two top-level statements and no functions chains both from the file box.
    const result = generateMermaidForFile("h.ts", "const a = 1;\nconst b = 2;\n");
    // Verify: the file box, both statement boxes, and one chained edge appear.
    assert.ok(result.includes('B_h_ts["h.ts"]\n'));
    assert.ok(result.includes("B_h_ts --> B_a_equals_1 --> B_b_equals_2\n"));
}

function test_buildDiagramWiresSameFileCallIntoCalleeAndBack(): void {
    // Scenario: run() calls helper() in the same file and keeps the result.
    const source = "function helper() {\n    return 1;\n}\nfunction run() {\n    const value = helper();\n    return value;\n}\n";
    const result = generateMermaidForFile("c.ts", source);
    // Verify: the output holds the call site box and an edge from it into helper's top box.
    assert.match(result, /B_\w*value\w*\["const value = helper\(\)"\]/);
    assert.match(result, /B_\w*value\w* --> B_helper/);
}

test("test_generateMermaidForFile_chainsTopLevelStatementsFromTheFileBox", test_buildDiagramChainsTopLevelStatementsFromTheFileBox);
test("test_generateMermaidForFile_wiresSameFileCallIntoCalleeAndBack", test_buildDiagramWiresSameFileCallIntoCalleeAndBack);
