import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { type ScreenBox, executeMouseDrag, loadSource, readNodeSize } from "./node-resize-helpers.ts";

function buildChainSource(): string {
    const ids: string[] = [];
    for (let index = 0; index < 14; index++)
        ids.push(`B_N${index}`);
    const blockLines: string[] = [];
    for (const id of ids)
        blockLines.push(`  ${id}["Block ${id}"]`);
    const chain = ["flowchart TD", ...blockLines, `  ${ids.join(" --> ")}`, `  ${ids[13]} --> ${ids[0]}`].join("\n");
    return `${chain}\n%% ==props==: {"blockId":"B_N5","width":200,"height":80}`;
}

async function setOutputScrollSoLineFiveEndsOffscreen() {
    // Scroll so the line from B_N5 to B_N6 ends off screen.
    await executeExpression(`(() => {
        const output = document.getElementById('output');
        const visibleBottom = output.getBoundingClientRect().top + output.clientTop + output.clientHeight;
        const rect = document.querySelectorAll('#diagram path.flowchart-link')[5].getBoundingClientRect();
        output.scrollTop += rect.top + rect.height / 2 - visibleBottom;
    })()`);
}

async function countOffscreenArrowHeads(): Promise<number> {
    // const headsBefore = await executeExpression("document.querySelectorAll('#diagram .offscreen-arrow-head').length");
    return await executeExpression<number>("document.querySelectorAll('#diagram .offscreen-arrow-head').length");
}

async function readBlockFiveBox(): Promise<ScreenBox> {
    // const box = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const boxJson = await executeExpression<string>(`JSON.stringify((() => {
        const box = document.querySelector('#diagram g.node[id*="flowchart-B_N5-"] rect').getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    })())`);
    return JSON.parse(boxJson);
}

async function assertOffscreenArrowHeadsReturnAfterResize() {
    await loadSource(buildChainSource());
    await setOutputScrollSoLineFiveEndsOffscreen();
    // await waitMilliseconds(300);
    await waitForTwoFrames();
    const headsBefore = await countOffscreenArrowHeads();
    assert.ok(headsBefore > 0, "a line that leaves the view has an arrow head");
    const box = await readBlockFiveBox();
    const middleY = (box.top + box.bottom) / 2;
    const sizeBefore = await readNodeSize("B_N5");
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 50, y: middleY });
    const sizeAfter = await readNodeSize("B_N5");
    assert.ok(Math.abs(sizeAfter.width - (sizeBefore.width + 50)) < 1.5);
    const headsAfter = await countOffscreenArrowHeads();
    assert.ok(headsAfter > 0, "the arrow heads exist again after the re-render");
}

function registerNodeResizeOffscreenArrowsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_off_screen_arrow_heads_are_drawn_again_after_a_resize", assertOffscreenArrowHeadsReturnAfterResize);
}

describe("node_resize_offscreen_arrows", registerNodeResizeOffscreenArrowsTests);
