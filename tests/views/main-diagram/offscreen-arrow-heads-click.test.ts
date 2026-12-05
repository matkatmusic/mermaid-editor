import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForScrollEnd, executeExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { CENTERED_WITHIN_PX, dispatchMouseClickOnArrowHead, findHead, loadChainWithBackEdge, measureBlockDistanceFromCenter, measureHeads, moveEdgeMiddleToBottomEdge, setOutputScrollTop } from "./offscreen-arrow-heads-helpers.ts";

async function sendMouseClickToUpwardArrowHead() {
    await dispatchMouseClickOnArrowHead("L_B_N23_B_N8_0");
}

async function assertClickingUpwardArrowHeadCentersEndBlock() {
    // Step: 24 blocks; the last block links back to B_N8, which is far above the visible area when scrolled to the bottom.
    await loadChainWithBackEdge(24, 8);
    await setOutputScrollTop("max");
    assert.ok(findHead(await measureHeads(), "L_B_N23_B_N8_0"));
    // Step: click the extra arrow head with the real mouse.
    await executeAndWaitForScrollEnd('#output', sendMouseClickToUpwardArrowHead);
    // Step: the end block B_N8 is in the middle of the visible area and no block is selected.
    assert.ok(await measureBlockDistanceFromCenter("B_N8") <= CENTERED_WITHIN_PX);
    assert.equal(await executeExpression("document.querySelectorAll('#diagram .editor-selected').length"), 0);
}

async function assertClickingDownwardArrowHeadCentersEndBlock() {
    // Step: scroll so the line B_N3 --> B_N4 runs off the bottom edge.
    await loadChainWithBackEdge(24, 8);
    await moveEdgeMiddleToBottomEdge("L_B_N3_B_N4_0");
    assert.ok(findHead(await measureHeads(), "L_B_N3_B_N4_0"));
    // Step: click its extra arrow head with the real mouse; the scrollbar over the bottom 16 px takes the click, so hide it.
    await executeExpression("document.getElementById('output').style.overflowX = 'hidden'");
    const distanceBeforeClick = await measureBlockDistanceFromCenter("B_N4");
    await dispatchMouseClickOnArrowHead("L_B_N3_B_N4_0");
    await waitMilliseconds(1500);
    // Step: the end block B_N4 is in the middle of the visible area.
    const distance = await measureBlockDistanceFromCenter("B_N4");
    assert.ok(distance <= CENTERED_WITHIN_PX, `B_N4 is ${distance}px from the middle, was ${distanceBeforeClick}px before the click`);
}

function registerOffscreenArrowHeadsClickTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_an_arrow_head_of_a_line_that_goes_up_centers_the_end_block_and_selects_nothing", assertClickingUpwardArrowHeadCentersEndBlock);
    test("test_clicking_an_arrow_head_of_a_line_that_goes_down_centers_the_end_block", assertClickingDownwardArrowHeadCentersEndBlock);
}

describe("offscreen arrow heads click", registerOffscreenArrowHeadsClickTests);
