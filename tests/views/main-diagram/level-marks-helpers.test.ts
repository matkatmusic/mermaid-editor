import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLevelsDiagramText, getLevels, getShapeTargets, measureBrightness, parseRgb } from "./level-marks-helpers.ts";

function testGetShapeTargetsStartsWithNoLevelBlockThenEachLevel() {
    // Scenario: the shape targets are the no-level block followed by one block per level.
    assert.deepEqual(getShapeTargets(), ['B_NONE', 'B_L1', 'B_L2', 'B_L3', 'B_L4', 'B_L5']);
}

function testParseRgbReadsThreeNumbers() {
    // Scenario: an rgba color string gives its first three numbers.
    assert.deepEqual(parseRgb('rgba(248, 200, 100, 0.5)'), [248, 200, 100]);
}

function testMeasureBrightnessOfWhiteIsHigherThanBlack() {
    // Scenario: white is brighter than black.
    assert.ok(measureBrightness('rgb(255, 255, 255)') > measureBrightness('rgb(0, 0, 0)'));
}

function testBuildLevelsDiagramTextHasBlockAndArrowForEachLevel() {
    // Scenario: each level has a block line and an arrow from the pick node.
    const diagramText = buildLevelsDiagramText();
    for (const level of getLevels()) {
        assert.ok(diagramText.includes(`  B_L${level}["Text"]`));
        assert.ok(diagramText.includes(`  Q_PICK --> B_L${level}`));
    }
}

function testBuildLevelsDiagramTextStartsWithFlowchartLine() {
    // Scenario: the first line is the flowchart header.
    assert.equal(buildLevelsDiagramText().split("\n")[0], "flowchart TD");
}

test("test_get_shape_targets_starts_with_no_level_block_then_each_level", testGetShapeTargetsStartsWithNoLevelBlockThenEachLevel);
test("test_parse_rgb_reads_three_numbers", testParseRgbReadsThreeNumbers);
test("test_measure_brightness_of_white_is_higher_than_black", testMeasureBrightnessOfWhiteIsHigherThanBlack);
test("test_build_levels_diagram_text_has_block_and_arrow_for_each_level", testBuildLevelsDiagramTextHasBlockAndArrowForEachLevel);
test("test_build_levels_diagram_text_starts_with_flowchart_line", testBuildLevelsDiagramTextStartsWithFlowchartLine);
