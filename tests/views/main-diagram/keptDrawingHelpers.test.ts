import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDiagram } from "./keptDrawingHelpers.ts";

function assertBuildDiagramPutsLevelColorInClassDefinition() {
    // Scenario: the given color appears for level 1 and level 5 in the class line.
    const diagramText = buildDiagram("#123456");
    assert.ok(diagramText.includes("level1:#123456,level5:#123456"));
}

function assertBuildDiagramStartsWithFlowchartLine() {
    // Scenario: the first line of the diagram text is the flowchart header.
    const diagramText = buildDiagram("#123456");
    assert.equal(diagramText.split("\n")[0], "flowchart TD");
}

test("test_build_diagram_puts_level_color_in_class_definition", assertBuildDiagramPutsLevelColorInClassDefinition);
test("test_build_diagram_starts_with_flowchart_line", assertBuildDiagramStartsWithFlowchartLine);
