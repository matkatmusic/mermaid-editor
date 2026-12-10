import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";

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


// The multiple-node Swap button is gone (task 188), so the pictures are drawn into the Walk back button only.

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
