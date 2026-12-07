import { test } from "node:test";
import assert from "node:assert/strict";
import { getInspectorAlignRowStyle, getInspectorButtonIconsStyle, getInspectorButtonsRowStyle, getInspectorClassPickerStyle, getInspectorDestinationStyle, getInspectorGridStyle } from "./inspectorSingleNodeControlsStyle.ts";

function assertAlignRowStyleHoldsPressedButtonRule() {
    // Scenario: the align row style holds the rules of the align buttons.  Step: read the style.
    const alignRowStyle = getInspectorAlignRowStyle();
    // Step: it holds the pressed button rule.
    assert.ok(alignRowStyle.includes('.align-button-row button[aria-pressed="true"]'));
}

function assertGridStyleHoldsGridRule() {
    // Scenario: the grid style holds the rule of the two column grid.  Step: read the style.
    const gridStyle = getInspectorGridStyle();
    // Step: it holds the grid rule.
    assert.ok(gridStyle.includes(".inspector-grid:not([hidden]) { display: grid;"));
}

function assertButtonsRowStyleHoldsDisabledIconRule() {
    // Scenario: the buttons row style holds the rule of the row buttons.  Step: read the style.
    const buttonsRowStyle = getInspectorButtonsRowStyle();
    // Step: it holds the disabled icon rule.
    assert.ok(buttonsRowStyle.includes("#nodeInspectorButtonsRow button:disabled svg"));
}

function assertButtonIconsStyleHoldsRemovedLineRule() {
    // Scenario: the icon style holds the colors of the icon lines.  Step: read the style.
    const buttonIconsStyle = getInspectorButtonIconsStyle();
    // Step: it holds the removed line rule.
    assert.ok(buttonIconsStyle.includes("#nodeInspectorButtonsRow svg .removed { stroke: #d50000; }"));
}

function assertDestinationStyleHoldsHiddenListRule() {
    // Scenario: the destination style holds the rules of the destination list.  Step: read the style.
    const destinationStyle = getInspectorDestinationStyle();
    // Step: it holds the hidden list rule.
    assert.ok(destinationStyle.includes("#destinationList[hidden] { display: none; }"));
}

function assertClassPickerStyleHoldsRowHoverRule() {
    // Scenario: the class picker style holds the rules of the picker rows.  Step: read the style.
    const classPickerStyle = getInspectorClassPickerStyle();
    // Step: it holds the hover rule of a row.
    assert.ok(classPickerStyle.includes(".class-picker-row:hover"));
}

test("test_getInspectorAlignRowStyle_styles_the_align_buttons", assertAlignRowStyleHoldsPressedButtonRule);
test("test_getInspectorGridStyle_styles_the_two_column_grid", assertGridStyleHoldsGridRule);
test("test_getInspectorButtonsRowStyle_styles_the_buttons_row", assertButtonsRowStyleHoldsDisabledIconRule);
test("test_getInspectorButtonIconsStyle_colors_the_icon_lines", assertButtonIconsStyleHoldsRemovedLineRule);
test("test_getInspectorDestinationStyle_styles_the_destination_list", assertDestinationStyleHoldsHiddenListRule);
test("test_getInspectorClassPickerStyle_styles_the_class_picker_rows", assertClassPickerStyleHoldsRowHoverRule);
