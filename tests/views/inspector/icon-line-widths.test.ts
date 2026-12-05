import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
// import { send } from "../../cdp.ts";
// import { dispatchNodeClick } from "../../editor-helpers.ts";
// import { ACTION_ICONS } from "../../../source/views/inspector/action-icons.ts";

// One entry for each line that shows: its screen width in px, and whether the picture scales that width.
function readLinesOf(svgSelector: string) {
    return executeExpression<string[]>(`[...document.querySelectorAll('${svgSelector}')].flatMap((svg) => [...svg.querySelectorAll('*')])
        .filter((shape) => shape instanceof SVGGeometryElement && getComputedStyle(shape).stroke !== 'none')
        .map((shape) => { const style = getComputedStyle(shape); return [style.strokeWidth, style.vectorEffect, style.strokeLinecap, style.strokeLinejoin].join(' '); })`);
}

function getThinLine() {
    return "1px non-scaling-stroke round round";
}

// A 1 px outline is sharp on half pixels; a 2 px outline is sharp on whole pixels.
function readBlurredBlocksOf(svgSelector: string) {
    return executeExpression<string[]>(`[...document.querySelectorAll('${svgSelector} rect')].filter((rect) => {
        const offset = getComputedStyle(rect).strokeWidth === '1px' ? 0.5 : 0;
        return ['x', 'y', 'width', 'height'].some((name) => Number(rect.getAttribute(name)) % 1 !== (name === 'x' || name === 'y' ? offset : 0));
    }).map((rect) => rect.outerHTML)`);
}

// test("test_every_action_picture_is_checked", () => {
//     assert.deepEqual(Object.keys(WORKED_ON_NODE_COUNTS).sort(), Object.keys(ACTION_ICONS).sort());
// });

// The multiple-node Swap button is gone (task 188), so the pictures are drawn into the Walk back button only.
// for (const [container, svgSelector] of [["single_node", "#walkBackBtn svg"], ["multiple_node", "#multiSwapBtn svg"]] as const) {
/* Disabled: task 193 moved Walk back to the header, so the inspector shows no picture button (17 line width tests, 1 size test, 3 wide window tests).
const THICK_LINE = "2px non-scaling-stroke round round";
// The number of selected node outlines in each picture: the blue blocks, and the crossed-out choice of "remove-choice".
const WORKED_ON_NODE_COUNTS: Record<string, number> = {
    "remove": 1, "remove-disconnect-child": 1, "swap-nodes": 4, "link-nodes": 2, "link-nodes-replace": 2, "detach-node": 1, "merge-node": 1, "walk-back": 1,
    "add-choice": 1, "remove-choices": 1, "remove-choice": 1, "add-static-after": 1, "insert-static-after": 1, "insert-static-before": 1,
    "add-decision-after": 1, "insert-decision-after": 1, "insert-decision-before": 1,
};
for (const [container, svgSelector] of [["single_node", "#walkBackBtn svg"]] as const) {
    for (const [name, workedOnCount] of Object.entries(WORKED_ON_NODE_COUNTS)) {
        test(`test_the_${name}_picture_has_2_px_node_lines_and_1_px_other_lines_in_the_${container}_inspector`, async () => {
            await resetEditorFixture();
            await executeExpression(`document.querySelector('${svgSelector}').innerHTML = ${JSON.stringify(ACTION_ICONS[name])}`);
            const lines = await readLinesOf(svgSelector);
            assert.deepEqual([...new Set(lines)].sort(), [THIN_LINE, THICK_LINE]);
            assert.equal(lines.filter((line) => line === THICK_LINE).length, workedOnCount);
            assert.deepEqual(await readBlurredBlocksOf(svgSelector), []);
        });
    }
}

test("test_a_picture_shows_at_one_screen_pixel_for_each_drawing_unit", async () => {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    const size = await executeExpression<number[]>("(() => { const box = document.querySelector('#walkBackBtn svg').getBoundingClientRect(); return [box.width, box.height]; })()");
    assert.deepEqual(size, [48, 40]);
});

async function readShownPictureSizes(windowWidth: number, nodeId: string) {
    await send("Emulation.setDeviceMetricsOverride", { width: windowWidth, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await dispatchNodeClick(nodeId);
    return executeExpression<{ pictures: string[]; outside: number }>(`(() => {
        const panel = nodeInspector.getBoundingClientRect();
        const buttons = [...document.querySelectorAll('#nodeInspectorButtonsRow button')].filter((button) => button.querySelector('svg') && button.checkVisibility());
        const pictures = buttons.map((button) => { const box = button.querySelector('svg').getBoundingClientRect(); const frame = button.getBoundingClientRect(); return [box.width, box.height, Math.round(frame.width), Math.round(frame.height)].join(' '); });
        const outside = buttons.filter((button) => { const box = button.getBoundingClientRect(); return box.bottom > panel.bottom || box.right > panel.right; }).length;
        return { pictures, outside };
    })()`);
}

for (const nodeId of ["B_LetGo", "Q_CHOICE_Q1_NEW2", "Q_Q1"]) {
    test(`test_every_picture_of_${nodeId}_shows_at_48_by_40_px_in_a_wide_window`, async () => {
        const { pictures, outside } = await readShownPictureSizes(1500, nodeId);
        assert.deepEqual([...new Set(pictures.map((picture) => picture.split(" ").slice(0, 2).join(" ")))], ["48 40"], pictures.join(" | "));
        assert.equal(outside, 0);
    });
}
*/

async function assertEveryLineOfTextAlignPicturesIsThin(rowId: string) {
    await resetEditorFixture();
    const lines = await readLinesOf(`#${rowId} svg`);
    assert.deepEqual([...new Set(lines)], [getThinLine()]);
    assert.deepEqual(await readBlurredBlocksOf(`#${rowId}`), []);
}

async function assertEveryLineOfNodeAlignPicturesIsThin() {
    await assertEveryLineOfTextAlignPicturesIsThin("nodeAlignRow");
}

async function assertEveryLineOfMultiNodeAlignPicturesIsThin() {
    await assertEveryLineOfTextAlignPicturesIsThin("multiNodeAlignRow");
}

function registerIconLineWidthTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_every_line_of_the_text_align_pictures_in_nodeAlignRow_is_1_px", assertEveryLineOfNodeAlignPicturesIsThin);
    test("test_every_line_of_the_text_align_pictures_in_multiNodeAlignRow_is_1_px", assertEveryLineOfMultiNodeAlignPicturesIsThin);
}

describe("icon line widths", registerIconLineWidthTests);
