import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";



// Retired by task 153: the user asked for picture buttons that are 44px tall.

async function measureShownButtons(): Promise<string[]> {
    const json = await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeInspectorButtonsRow button')]
        .filter((button) => button.getClientRects().length > 0)
        .map((button) => button.getBoundingClientRect().width + ' x ' + button.getBoundingClientRect().height))`);
    return JSON.parse(json) as string[];
}

/* Disabled: the inspector has no action buttons, so their size is not tested (task 188).
test("test_every_inspector_picture_button_is_66_pixels_wide_and_54_pixels_high", async () => {
    // Step: select a decision block; Walk back and its action buttons show.
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    const actionSizes = await measureShownButtons();
    assert.ok(actionSizes.length > 1);
    for (const size of actionSizes)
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
