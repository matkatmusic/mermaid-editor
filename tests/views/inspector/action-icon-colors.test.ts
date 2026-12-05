import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

// Disabled with the tests below: top-level hook and color constants are not allowed.
// registerBrowserHooks(import.meta.url, openEditorDrawer);
// const BLUE = "rgb(21, 101, 192)";
// const GREEN = "rgb(46, 139, 58)";
// const RED = "rgb(213, 0, 0)";
// const BLACK = "rgb(0, 0, 0)";
// const GREY = "rgb(239, 239, 239)";

// Reads one style of every matching element in light mode, then in dark mode.
async function readStyleInBothModes(selector: string, styleName: string): Promise<string[]> {
    const json = await executeExpression<string>(`JSON.stringify([false, true].flatMap((isDark) => {
        document.body.classList.toggle('dark', isDark);
        return [...document.querySelectorAll(${JSON.stringify(selector)})].map((element) => getComputedStyle(element)[${JSON.stringify(styleName)}]);
    }))`);
    return JSON.parse(json) as string[];
}

// The decision block shows the "remove-choices" button, which has blue, red and black parts.
async function assertEveryValueIs(selector: string, styleName: string, expected: string) {
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    const values = await readStyleInBothModes(selector, styleName);
    assert.ok(values.length > 0, `nothing matches ${selector}`);
    const expectedValues: string[] = [];
    for (const _value of values)
        expectedValues.push(expected);
    assert.deepEqual(values, expectedValues, selector);
}

/* Disabled: task 193 moved Walk back to the header, so the inspector shows no picture button.
test("test_selected_block_outline_is_blue_in_both_modes", async () => {
    await assertEveryValueIs("#nodeInspectorButtonsRow svg .selected", "stroke", BLUE);
});

test("test_the_walk_back_picture_has_blue_footprints_in_both_modes", async () => {
    await assertEveryValueIs("#walkBackBtn svg .feet", "fill", BLUE);
});
*/

/* Disabled: the inspector has no action buttons, so their pictures are not checked (task 188).
test("test_new_parts_are_green_in_both_modes", async () => {
    await assertEveryValueIs("#nodeInspectorActions [data-action=\"add-choice\"] svg .new", "stroke", GREEN);
});

test("test_the_plus_is_green_in_both_modes", async () => {
    await assertEveryValueIs("#nodeInspectorActions svg .plus", "stroke", GREEN);
});

test("test_the_cross_and_the_removed_arrows_are_red_in_both_modes", async () => {
    await assertEveryValueIs("#nodeInspectorActions svg .cross", "stroke", RED);
});

test("test_removed_blocks_and_arrows_are_red_in_both_modes", async () => {
    await assertEveryValueIs("#nodeInspectorActions svg .removed", "stroke", RED);
});
*/

/* Disabled: task 193 moved Walk back to the header, so the inspector shows no picture button.
test("test_kept_blocks_and_arrows_are_black_in_both_modes", async () => {
    await assertEveryValueIs("#nodeInspectorButtonsRow svg > :not([class])", "stroke", BLACK);
});

test("test_picture_buttons_have_the_same_grey_background_in_both_modes", async () => {
    await assertEveryValueIs("#nodeInspectorButtonsRow button", "backgroundColor", GREY);
});

test("test_a_disabled_button_shows_a_faded_picture", async () => {
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    await executeExpression("document.getElementById('walkBackBtn').disabled = true");
    const values = await readStyleInBothModes("#walkBackBtn svg", "opacity");
    assert.deepEqual(values, ["0.35", "0.35"]);
});
*/
