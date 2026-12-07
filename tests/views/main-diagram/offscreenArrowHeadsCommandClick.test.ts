import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeAndWaitForScrollEnd, executeExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getCenteredWithinPixels, dispatchCommandClickWithMouse, loadChainWithBackEdge, measureBlockDistanceFromCenter, moveEdgeMiddleToBottomEdge } from "./offscreenArrowHeadsHelpers.ts";

async function setScrollSoStartBlockIsAboveWithLowerLineVisible(): Promise<void> {
    await executeExpression(`(() => {
        const output = document.getElementById('output');
        const visibleTop = output.getBoundingClientRect().top + output.clientTop;
        const rect = document.querySelector('#diagram path.flowchart-link[data-id="L_B_N8_B_N9_0"]').getBoundingClientRect();
        output.scrollTop += rect.top + rect.height / 2 - visibleTop;
    })()`);
    await waitForTwoFrames();
}

async function findClickablePointOnLine(): Promise<{ x: number; y: number } | null> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const path = document.querySelector('#diagram path.flowchart-link[data-id="L_B_N8_B_N9_0"]');
        for (let step = 0; step <= 200; step++) {
            const point = path.getPointAtLength(path.getTotalLength() * step / 200).matrixTransform(path.getScreenCTM());
            if (document.elementFromPoint(point.x, point.y) === path)
                return { x: point.x, y: point.y };
        }
        return null;
    })())`));
}

async function assertCommandClickingTheVisiblePartOfALineCentersTheStartBlock(): Promise<void> {
    // Step: scroll so B_N8 is above the visible area and the lower half of its line to B_N9 shows.
    await loadChainWithBackEdge(24, 8);
    await setScrollSoStartBlockIsAboveWithLowerLineVisible();
    assert.equal(await executeExpression(`document.querySelector('#diagram [id*="flowchart-B_N8-"]').getBoundingClientRect().bottom < document.getElementById('output').getBoundingClientRect().top`), true);
    // Step: find a point on the line that the mouse can hit.
    const point = await findClickablePointOnLine();
    assert.ok(point, "no point of the line can be clicked");
    // Step: Command-click that point; the start block B_N8 is in the middle of the visible area.
    await executeAndWaitForScrollEnd('#output', dispatchCommandClickWithMouse.bind(null, point.x, point.y));
    const distance = await measureBlockDistanceFromCenter("B_N8");
    assert.ok(distance <= getCenteredWithinPixels(), `B_N8 is ${distance}px from the middle`);
}

async function findExtraArrowHeadCenter(): Promise<{ x: number; y: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const rect = document.querySelector('#diagram .offscreen-arrow-head[data-edge-id="L_B_N3_B_N4_0"]').getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
}

async function assertCommandClickingAnExtraArrowHeadCentersTheStartBlock(): Promise<void> {
    // Step: scroll so the line B_N3 --> B_N4 runs off the bottom edge.
    await loadChainWithBackEdge(24, 8);
    await moveEdgeMiddleToBottomEdge("L_B_N3_B_N4_0");
    // The overlay scrollbar takes the click at the bottom edge, so hide it.
    await executeExpression("document.getElementById('output').style.overflowX = 'hidden'");
    const center = await findExtraArrowHeadCenter();
    // Step: Command-click the extra arrow head; the start block B_N3 is in the middle of the visible area.
    await executeAndWaitForScrollEnd('#output', dispatchCommandClickWithMouse.bind(null, center.x, center.y));
    const distance = await measureBlockDistanceFromCenter("B_N3");
    assert.ok(distance <= getCenteredWithinPixels(), `B_N3 is ${distance}px from the middle`);
}

function registerOffscreenArrowHeadsCommandClickTests(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_command_clicking_the_visible_part_of_a_line_centers_the_start_block", assertCommandClickingTheVisiblePartOfALineCentersTheStartBlock);
    test("test_command_clicking_an_extra_arrow_head_centers_the_start_block", assertCommandClickingAnExtraArrowHeadCentersTheStartBlock);
}

describe("offscreen arrow heads command click", registerOffscreenArrowHeadsCommandClickTests);
