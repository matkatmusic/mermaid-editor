import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWalkDiagramText } from "./phoneSidePathsHelpers.ts";

function assertEachUndeclaredNodeGetsOneDeclaration() {
    // Scenario: a node that appears only in arrows gets one declaration line.
    const text = buildWalkDiagramText(["B_A --> B_B", "B_B --> B_C"]);
    const expected = ["flowchart TD", '  B_A["B_A"]', '  B_B["B_B"]', '  B_C["B_C"]', "  B_A --> B_B", "  B_B --> B_C", ""].join("\n");
    assert.equal(text, expected);
}

function assertDeclaredNodesGetNoExtraDeclaration() {
    // Scenario: square and curly declaration lines stop an extra declaration.
    const text = buildWalkDiagramText(['Q_ASK{"Ask?"}', 'B_A["Start"]', "B_A --> Q_ASK"]);
    const expected = ["flowchart TD", '  Q_ASK{"Ask?"}', '  B_A["Start"]', "  B_A --> Q_ASK", ""].join("\n");
    assert.equal(text, expected);
}

test("test_walk_diagram_text_declares_each_undeclared_node_once", assertEachUndeclaredNodeGetsOneDeclaration);
test("test_walk_diagram_text_skips_nodes_that_have_a_declaration_line", assertDeclaredNodesGetNoExtraDeclaration);
