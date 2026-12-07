import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSourceWithSizeWrappers } from "./node-size.ts";

function getSizeStylePrefix(): string {
    return "display:flex;";
}

function assertAlignWrapperOfASizedBlockMovesTheTextLeftAndDown(): void {
    // Scenario: left = flex-start across, bottom = flex-end down; the label lines get text-align:left.
    const propsLine = '%% ==props==: {"blockId":"B_A","alignment":"bottom","justification":"left","width":352,"height":154}';
    const source = `flowchart TD\n  B_A["Hello"]\n${propsLine}`;
    const style = `${getSizeStylePrefix()}align-items:flex-end;justify-content:flex-start;width:max(344px,25ch);min-height:max(146px,2lh);white-space:normal;margin:-8px -12px`;
    const expected = `flowchart TD\n  B_A["<div style='${style}'><div style='text-align:left'>Hello</div></div>"]\n${propsLine}`;
    assert.equal(buildSourceWithSizeWrappers(source), expected);
}

test("test_align_wrapper_of_a_sized_block_moves_the_text_left_and_down", assertAlignWrapperOfASizedBlockMovesTheTextLeftAndDown);

function assertAlignWrapperOfASizedBlockMovesTheTextRightAndUp(): void {
    const propsLine = '%% ==props==: {"blockId":"B_A","alignment":"top","justification":"right","width":352,"height":154}';
    const source = `flowchart TD\n  B_A["Hello"]\n${propsLine}`;
    const style = `${getSizeStylePrefix()}align-items:flex-start;justify-content:flex-end;width:max(344px,25ch);min-height:max(146px,2lh);white-space:normal;margin:-8px -12px`;
    const expected = `flowchart TD\n  B_A["<div style='${style}'><div style='text-align:right'>Hello</div></div>"]\n${propsLine}`;
    assert.equal(buildSourceWithSizeWrappers(source), expected);
}

test("test_align_wrapper_of_a_sized_block_moves_the_text_right_and_up", assertAlignWrapperOfASizedBlockMovesTheTextRightAndUp);

function assertAlignWrapperKeepsTheCentreTextOfASizedBlockWhenOnlyTheVerticalValueIsSet(): void {
    const source = 'flowchart TD\n  B_A["Hello"]\n%% ==props==: {"blockId":"B_A","alignment":"top","justification":"center","width":352,"height":154}';
    const style = `${getSizeStylePrefix()}align-items:flex-start;justify-content:center;width:max(344px,25ch);min-height:max(146px,2lh);white-space:normal;margin:-8px -12px`;
    assert.ok(buildSourceWithSizeWrappers(source).includes(`B_A["<div style='${style}'><div>Hello</div></div>"]`));
}

test("test_align_wrapper_keeps_the_centre_text_of_a_sized_block_when_only_the_vertical_value_is_set", assertAlignWrapperKeepsTheCentreTextOfASizedBlockWhenOnlyTheVerticalValueIsSet);

function assertAlignWrapperGoesAroundTheLabelOfASizedHexagonDecision(): void {
    const source = 'flowchart TD\n  Q_A{{"Hi?"}}\n%% ==props==: {"blockId":"Q_A","alignment":"bottom","justification":"right","width":352,"height":154}';
    const style = `${getSizeStylePrefix()}align-items:flex-end;justify-content:flex-end;width:max(256px,25ch);min-height:max(106px,2lh);white-space:normal;margin:-11px -12px`;
    assert.ok(buildSourceWithSizeWrappers(source).includes(`Q_A{{"<div style='${style}'><div style='text-align:right'>Hi?</div></div>"}}`));
}

test("test_align_wrapper_goes_around_the_label_of_a_sized_hexagon_decision", assertAlignWrapperGoesAroundTheLabelOfASizedHexagonDecision);
