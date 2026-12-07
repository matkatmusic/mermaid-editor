import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import type { HeadMeasure, HeadReport } from "./offscreenArrowHeadsHelpers.ts";
import { getNearEdgePixels, getTolerancePixels, findHead, loadChain, measureHeads, moveEdgeMiddleToBottomEdge, setOutputScrollTop } from "./offscreenArrowHeadsHelpers.ts";

describe("offscreen arrow heads", registerHooksAndTests);

function registerHooksAndTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_no_extra_arrow_head_when_every_end_point_is_on_screen", test_assert_no_extra_arrow_head_when_every_end_point_is_on_screen);
    test("test_an_edge_that_goes_down_off_the_bottom_gets_an_arrow_head_pointing_down_near_the_bottom_edge", test_assert_an_edge_that_goes_down_off_the_bottom_gets_an_arrow_head_pointing_down_near_the_bottom_edge);
    test("test_an_edge_that_goes_up_off_the_top_gets_an_arrow_head_pointing_up_near_the_top_edge", test_assert_an_edge_that_goes_up_off_the_top_gets_an_arrow_head_pointing_up_near_the_top_edge);
    test("test_the_extra_arrow_head_is_gone_after_a_pan_that_brings_the_end_point_on_screen", test_assert_the_extra_arrow_head_is_gone_after_a_pan_that_brings_the_end_point_on_screen);
    test("test_the_extra_arrow_head_has_the_same_fill_as_the_normal_arrow_head", test_assert_the_extra_arrow_head_has_the_same_fill_as_the_normal_arrow_head);
    test("test_after_a_zoom_out_the_extra_arrow_head_tip_is_inside_the_visible_area", test_assert_after_a_zoom_out_the_extra_arrow_head_tip_is_inside_the_visible_area);
}

async function test_assert_no_extra_arrow_head_when_every_end_point_is_on_screen() {
    await loadChain(3);
    const report = await measureHeads();
    assert.equal(report.heads.length, 0, JSON.stringify(report.heads));
}

async function test_assert_an_edge_that_goes_down_off_the_bottom_gets_an_arrow_head_pointing_down_near_the_bottom_edge() {
    await loadChain(14);
    await moveEdgeMiddleToBottomEdge("L_B_N3_B_N4_0");
    const report = await measureHeads();
    const head = findHead(report, "L_B_N3_B_N4_0");
    assert.ok(head, JSON.stringify(report.heads));
    console.log(`MEASURED down head: ${JSON.stringify({ visibleBottom: report.visible.bottom, tip: head.tip, base: head.base, headRect: head.rect })}`);
    assert.ok(head.tip.y > head.base.y, `tip ${head.tip.y}, base ${head.base.y}`);
    assert.ok(Math.abs(head.tip.x - head.base.x) < Math.abs(head.tip.y - head.base.y), JSON.stringify(head));
    assert.ok(head.rect.bottom <= report.visible.bottom + getTolerancePixels(), `head bottom ${head.rect.bottom}, visible bottom ${report.visible.bottom}`);
    assert.ok(head.rect.bottom >= report.visible.bottom - getNearEdgePixels(), `head bottom ${head.rect.bottom}, visible bottom ${report.visible.bottom}`);
}

async function test_assert_an_edge_that_goes_up_off_the_top_gets_an_arrow_head_pointing_up_near_the_top_edge() {
    await loadChain(14);
    await setOutputScrollTop("max");
    const report = await measureHeads();
    const head = findHead(report, "L_B_N13_B_N0_0");
    assert.ok(head, JSON.stringify(report.heads));
    assert.ok(head.tip.y < head.base.y, `tip ${head.tip.y}, base ${head.base.y}`);
    assert.ok(Math.abs(head.tip.x - head.base.x) < Math.abs(head.tip.y - head.base.y), JSON.stringify(head));
    assert.ok(head.rect.top >= report.visible.top - getTolerancePixels(), `head top ${head.rect.top}, visible top ${report.visible.top}`);
    assert.ok(head.rect.top <= report.visible.top + getNearEdgePixels(), `head top ${head.rect.top}, visible top ${report.visible.top}`);
}

async function test_assert_the_extra_arrow_head_is_gone_after_a_pan_that_brings_the_end_point_on_screen() {
    await loadChain(14);
    await setOutputScrollTop("max");
    assert.ok(findHead(await measureHeads(), "L_B_N13_B_N0_0"));
    await setOutputScrollTop(0);
    const report = await measureHeads();
    assert.equal(findHead(report, "L_B_N13_B_N0_0"), undefined, JSON.stringify(report.heads));
}

async function test_assert_the_extra_arrow_head_has_the_same_fill_as_the_normal_arrow_head() {
    await loadChain(14);
    await setOutputScrollTop("max");
    const report = await measureHeads();
    const head = findHead(report, "L_B_N13_B_N0_0");
    assert.ok(head, JSON.stringify(report.heads));
    assert.equal(head.fill, report.normalMarkerFill);
}

async function test_assert_after_a_zoom_out_the_extra_arrow_head_tip_is_inside_the_visible_area() {
    await loadChain(14);
    await setOutputScrollTop("max");
    await executeExpression("document.getElementById('zoomOutBtn').click()");
    const report = await measureHeads();
    assert.ok(findHead(report, "L_B_N13_B_N0_0"), JSON.stringify(report.heads));
    for (const head of report.heads) {
        assertTipIsInsideVisibleArea(head, report);
    }
}

function assertTipIsInsideVisibleArea(head: HeadMeasure, report: HeadReport) {
    const tipIsBelowVisibleTop = head.tip.y >= report.visible.top - getTolerancePixels();
    const tipIsAboveVisibleBottom = head.tip.y <= report.visible.bottom + getTolerancePixels();
    const tipIsInsideVisibleRows = tipIsBelowVisibleTop && tipIsAboveVisibleBottom;
    assert.ok(tipIsInsideVisibleRows, JSON.stringify(head));
    const tipIsRightOfVisibleLeft = head.tip.x >= report.visible.left - getTolerancePixels();
    const tipIsLeftOfVisibleRight = head.tip.x <= report.visible.right + getTolerancePixels();
    const tipIsInsideVisibleColumns = tipIsRightOfVisibleLeft && tipIsLeftOfVisibleRight;
    assert.ok(tipIsInsideVisibleColumns, JSON.stringify(head));
}
