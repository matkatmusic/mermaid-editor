import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

interface ElementSize {
    width: number;
    height: number;
    fontSize: string;
}

function buildDiagramWithNoteAndSidePath() {
    // B_A has a note button; B_B has a second parent, so it has a "(1)" badge button.
    return [
        "flowchart TD",
        '  %% ==props==: {"blockId":"B_A","note":"a note"}',
        '  B_A["A"]',
        '  B_B["B"]',
        '  B_SIDE["Side"]',
        "  B_SIDE --> B_B",
        "  B_A --> B_B",
        "",
    ].join("\n");
}

async function openPhoneButtonsDiagram() {
    const diagramWithNoteAndSidePath = buildDiagramWithNoteAndSidePath();
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-button-heights.mmd', ${JSON.stringify(diagramWithNoteAndSidePath)})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

async function measureElements(selector: string) {
    const json = await executeExpression<string>(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(selector)})].map((element) => {
        const box = element.getBoundingClientRect();
        return { width: box.width, height: box.height, fontSize: getComputedStyle(element).fontSize };
    }))`);
    return JSON.parse(json) as ElementSize[];
}

async function assertHalfHeightWithOldFont(selector: string) {
    // The height measured in the test page before the change.
    const oldSideButtonHeight = 32.89;
    await openPhoneButtonsDiagram();
    const [button] = await measureElements(selector);
    assert.ok(Math.abs(button.height - oldSideButtonHeight / 2) <= 1, `${selector} is ${button.height} high`);
    assert.equal(button.fontSize, "13px");
}

async function assertNoteButtonHasHalfItsOldHeightWithOldFontSize() {
    await assertHalfHeightWithOldFont("#phoneDiagram .phone-note-mark");
}

async function assertSideBadgeButtonHasHalfItsOldHeightWithOldFontSize() {
    await assertHalfHeightWithOldFont("#phoneDiagram .phone-side-badge:not(.phone-note-mark)");
}

async function assertTopButtonAreaHasHalfItsOldHeight() {
    // The height measured in the test page before the change.
    const oldTopBarHeight = 93.69;
    await openPhoneButtonsDiagram();
    const [topBar] = await measureElements("#phoneTopBar");
    assert.ok(Math.abs(topBar.height - oldTopBarHeight / 2) <= 1, `the top area is ${topBar.height} high`);
}

async function assertEachTopButtonKeepsItsWidthAndHeight() {
    // The sizes measured in the test page before the change.
    const oldTopButtonSizes = [[75.36, 32.89], [123.19, 32.89], [90.8, 32.89]];
    await openPhoneButtonsDiagram();
    const buttons = await measureElements("#phoneTopBar button");
    const roundedSizes: number[][] = [];
    for (const button of buttons) {
        roundedSizes.push([Number(button.width.toFixed(2)), Number(button.height.toFixed(2))]);
    }
    assert.deepEqual(roundedSizes, oldTopButtonSizes);
}

function registerPhoneButtonHeightTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_note_button_has_half_its_old_height_with_the_old_font_size", assertNoteButtonHasHalfItsOldHeightWithOldFontSize);
    test("test_a_side_path_badge_button_has_half_its_old_height_with_the_old_font_size", assertSideBadgeButtonHasHalfItsOldHeightWithOldFontSize);
    test("test_the_top_button_area_has_half_its_old_height", assertTopButtonAreaHasHalfItsOldHeight);
    test("test_each_top_button_keeps_its_width_and_height", assertEachTopButtonKeepsItsWidthAndHeight);
}

describe("phone button heights", registerPhoneButtonHeightTests);
