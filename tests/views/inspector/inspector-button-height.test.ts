import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression } from "../../cdp.ts";
import { executeExpression, send } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
// import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
// import { dispatchMouseClickOnNode } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";

// registerBrowserHooks(import.meta.url, openEditorDrawer);

// const SOURCE = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
// // Measured with the old padding (6px 10px) before task 67 changed it.
// const HEIGHT_BEFORE_TASK_67 = 31;
// const FONT_SIZE_BEFORE_TASK_67 = 13.3333;

// Retired by task 153: the user asked for picture buttons that are 44px tall.
// test("test_inspector_buttons_are_twenty_to_twenty_five_percent_shorter_and_keep_the_font_size", async () => {
//     // Scenario: select a static block; its action buttons show in the inspector.
//     await resetEditorFixture();
//     await setEditorSource(SOURCE);
//     // await waitMilliseconds(500);
//     await dispatchMouseClickOnNode("B_A");
//     // await waitMilliseconds(300);
//     // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
//     const measured: { count: number; heights: number[]; fontSizes: number[]; walkBackHeight: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
//         const buttons = [...document.querySelectorAll('#nodeInspectorActions button')];
//         const walkBack = document.getElementById('walkBackBtn');
//         return { count: buttons.length, heights: buttons.map((button) => button.getBoundingClientRect().height), fontSizes: buttons.map((button) => parseFloat(getComputedStyle(button).fontSize)), walkBackHeight: walkBack.getBoundingClientRect().height };
//     })())`));
//     console.log(`MEASURED button height: ${JSON.stringify(measured)}`);
//     assert.ok(measured.count > 0);
//     for (const height of [...measured.heights, measured.walkBackHeight]) {
//         const ratio = height / HEIGHT_BEFORE_TASK_67;
//         assert.ok(ratio >= 0.75 && ratio <= 0.80, `height ${height}px against ${HEIGHT_BEFORE_TASK_67}px before`);
//     }
//     for (const fontSize of measured.fontSizes)
//         assert.equal(fontSize, FONT_SIZE_BEFORE_TASK_67);
// });

async function measureShownButtons(): Promise<string[]> {
    const json = await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeInspectorButtonsRow button')]
        .filter((button) => button.getClientRects().length > 0)
        .map((button) => button.getBoundingClientRect().width + ' x ' + button.getBoundingClientRect().height))`);
    return JSON.parse(json) as string[];
}

// test("test_every_inspector_picture_button_is_54_pixels_wide_and_44_pixels_high", async () => {
/* Disabled: the inspector has no action buttons, so their size is not tested (task 188).
test("test_every_inspector_picture_button_is_66_pixels_wide_and_54_pixels_high", async () => {
    // Step: select a decision block; Walk back and its action buttons show.
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    const actionSizes = await measureShownButtons();
    assert.ok(actionSizes.length > 1);
    for (const size of actionSizes)
        // assert.equal(size, "54 x 44");
        assert.equal(size, "66 x 54");
});

test("test_in_a_narrow_window_the_picture_buttons_stay_on_one_row_and_get_smaller_in_proportion", async () => {
    // Step: make the window narrow, with the drawer open and the phone view shown.
    await resetEditorFixture();
    await send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 1000, deviceScaleFactor: 1, mobile: false });
    // Step: select a static block; it shows 8 buttons.
    await dispatchNodeClick("B_Start");
    const boxes = JSON.parse(await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeInspectorButtonsRow button')]
        .filter((button) => button.getClientRects().length > 0)
        .map((button) => button.getBoundingClientRect()))`)) as DOMRect[];
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    // assert.equal(boxes.length, 7);
    assert.equal(boxes.length, 8);
    // Each button shares one row, is under 66 pixels wide, and keeps the 66 x 54 shape.
    for (const box of boxes) {
        assert.equal(box.top, boxes[0]!.top);
        assert.ok(box.width < 66, `width ${box.width}`);
        assert.ok(Math.abs(box.height / box.width - 54 / 66) < 0.02, `size ${box.width} x ${box.height}`);
    }
});
*/

async function assertNoPictureButtonShowsDuringRemovalPreview() {
    // Step: Remove on a decision block opens the removal preview.
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    await triggerInspectorAction("remove");
    assert.deepEqual(await measureShownButtons(), []);
}

function registerInspectorButtonHeightTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_no_picture_button_shows_during_the_removal_preview", assertNoPictureButtonShowsDuringRemovalPreview);
}

describe("inspector button height", registerInspectorButtonHeightTests);
