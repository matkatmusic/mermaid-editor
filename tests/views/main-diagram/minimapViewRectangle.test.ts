import { describe, test } from "node:test";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { getIsViewOnPaneExpression,isBlockCentered, readCenterOfMapBlock, sendMouse, resetEditorAndOpenMinimap } from "./minimapHelpers.ts";

async function assertTheViewRectangleCoversTheAreaThatTheMainViewShows() {
    await resetEditorAndOpenMinimap();
    await waitForExpression(getIsViewOnPaneExpression());
}

async function assertTheViewRectangleFollowsAScroll() {
    await resetEditorAndOpenMinimap();
    const readViewTop = "Number(document.getElementById('minimapView').getAttribute('y'))";
    const topBefore = await executeExpression<number>(readViewTop);
    await executeExpression("document.getElementById('output').scrollTop += 600");
    await waitForExpression(`${readViewTop} > ${topBefore} + 100`);
    await waitForExpression(getIsViewOnPaneExpression());
}

async function assertTheViewRectangleFollowsAZoom() {
    await resetEditorAndOpenMinimap();
    const readViewWidth = "Number(document.getElementById('minimapView').getAttribute('width'))";
    const widthBefore = await executeExpression<number>(readViewWidth);
    await executeExpression("document.getElementById('zoomInBtn').click()");
    await waitForExpression(`${readViewWidth} < ${widthBefore}`);
    await waitForExpression(getIsViewOnPaneExpression());
}

async function assertTheViewRectangleFollowsANewWindowSize() {
    await resetEditorAndOpenMinimap();
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
    await waitForExpression(getIsViewOnPaneExpression());
}

async function assertAClickOnTheMinimapCentersTheMainViewOnThatPoint() {
    await resetEditorAndOpenMinimap();
    const point = await readCenterOfMapBlock(20);
    await sendMouse("mousePressed", point);
    await sendMouse("mouseReleased", point);
    await waitForExpression(isBlockCentered(20));
}

async function assertADragOnTheMinimapMovesTheMainView() {
    await resetEditorAndOpenMinimap();
    await sendMouse("mousePressed", await readCenterOfMapBlock(5));
    const endPoint = await readCenterOfMapBlock(25);
    await sendMouse("mouseMoved", endPoint);
    await sendMouse("mouseReleased", endPoint);
    await waitForExpression(isBlockCentered(25));
}

function registerMinimapViewRectangleTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_view_rectangle_covers_the_area_that_the_main_view_shows", assertTheViewRectangleCoversTheAreaThatTheMainViewShows);
    test("test_the_view_rectangle_follows_a_scroll", assertTheViewRectangleFollowsAScroll);
    test("test_the_view_rectangle_follows_a_zoom", assertTheViewRectangleFollowsAZoom);
    test("test_the_view_rectangle_follows_a_new_window_size", assertTheViewRectangleFollowsANewWindowSize);
    test("test_a_click_on_the_minimap_centers_the_main_view_on_that_point", assertAClickOnTheMinimapCentersTheMainViewOnThatPoint);
    test("test_a_drag_on_the_minimap_moves_the_main_view", assertADragOnTheMinimapMovesTheMainView);
}

describe("minimap view rectangle", registerMinimapViewRectangleTests);
