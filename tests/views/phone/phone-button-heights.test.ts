import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// B_A has a note button; B_B has a second parent, so it has a "(1)" badge button.
const DIAGRAM_WITH_NOTE_AND_SIDE_PATH = [
    "flowchart TD",
    '  %% ==props==: {"blockId":"B_A","note":"a note"}',
    '  B_A["A"]',
    '  B_B["B"]',
    '  B_SIDE["Side"]',
    "  B_SIDE --> B_B",
    "  B_A --> B_B",
    "",
].join("\n");

interface ElementSize {
    width: number;
    height: number;
    fontSize: string;
}

async function openPhoneButtonsDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`showOpenedFile('/tmp/phone-button-heights.mmd', ${JSON.stringify(DIAGRAM_WITH_NOTE_AND_SIDE_PATH)})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

function measureElements(selector: string) {
    return executeExpression<string>(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(selector)})].map((element) => {
        const box = element.getBoundingClientRect();
        return { width: box.width, height: box.height, fontSize: getComputedStyle(element).fontSize };
    }))`).then((json) => JSON.parse(json) as ElementSize[]);
}

// The sizes measured in the test page before the change.
const OLD_SIDE_BUTTON_HEIGHT = 32.89;
const OLD_TOP_BAR_HEIGHT = 93.69;
const OLD_TOP_BUTTON_SIZES = [[75.36, 32.89], [123.19, 32.89], [90.8, 32.89]];

async function checkHalfHeightWithOldFont(selector: string) {
    await openPhoneButtonsDiagram();
    const [button] = await measureElements(selector);
    assert.ok(Math.abs(button.height - OLD_SIDE_BUTTON_HEIGHT / 2) <= 1, `${selector} is ${button.height} high`);
    assert.equal(button.fontSize, "13px");
}

test("test_the_note_button_has_half_its_old_height_with_the_old_font_size", async () => {
    await checkHalfHeightWithOldFont("#phoneDiagram .phone-note-mark");
});

test("test_a_side_path_badge_button_has_half_its_old_height_with_the_old_font_size", async () => {
    await checkHalfHeightWithOldFont("#phoneDiagram .phone-side-badge:not(.phone-note-mark)");
});

test("test_the_top_button_area_has_half_its_old_height", async () => {
    await openPhoneButtonsDiagram();
    const [topBar] = await measureElements("#phoneTopBar");
    assert.ok(Math.abs(topBar.height - OLD_TOP_BAR_HEIGHT / 2) <= 1, `the top area is ${topBar.height} high`);
});

test("test_each_top_button_keeps_its_width_and_height", async () => {
    await openPhoneButtonsDiagram();
    const buttons = await measureElements("#phoneTopBar button");
    assert.deepEqual(buttons.map((button) => [Number(button.width.toFixed(2)), Number(button.height.toFixed(2))]), OLD_TOP_BUTTON_SIZES);
});
