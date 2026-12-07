import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { setEditorSource } from "../../editorHelpers.ts";
import { dispatchClickWithMouse } from "../../filteredRouteViewHelpers.ts";
import { getChainLength, buildChainText,countDrawnShapes, resetEditorWithClosedMinimap, resetEditorAndOpenMinimap } from "./minimapHelpers.ts";

async function assertTheMinimapIsClosedUntilItsButtonIsClicked() {
    await resetEditorWithClosedMinimap();
    assert.equal(await executeExpression("document.getElementById('minimap').checkVisibility()"), false);
    assert.equal(await executeExpression("document.getElementById('minimapBtn').getAttribute('aria-pressed')"), "false");
}

async function assertTheMinimapButtonIsNextToTheZoomLabelInOneGroup() {
    await resetEditorWithClosedMinimap();
    assert.equal(await executeExpression("document.getElementById('minimapBtn').parentElement.id"), "zoomGroup");
    assert.equal(await executeExpression("document.getElementById('mainZoomControls').parentElement.id"), "zoomGroup");
}

async function assertAClickOnTheMinimapButtonShowsTheMapInTheBottomRightCornerOfTheMainView() {
    await resetEditorAndOpenMinimap();
    assert.equal(await executeExpression("document.getElementById('minimapBtn').getAttribute('aria-pressed')"), "true");
    const gaps = await executeExpression<{ right: number; bottom: number }>("(() => { const map = document.getElementById('minimap').getBoundingClientRect(); const pane = document.getElementById('output').getBoundingClientRect(); return { right: pane.right - map.right, bottom: pane.bottom - map.bottom }; })()");
    assert.ok(Math.abs(gaps.right - 16) <= 1, JSON.stringify(gaps));
    assert.ok(Math.abs(gaps.bottom - 12) <= 1, JSON.stringify(gaps));
}

async function assertASecondClickOnTheMinimapButtonClosesTheMap() {
    await resetEditorAndOpenMinimap();
    await dispatchClickWithMouse("#minimapBtn");
    assert.equal(await executeExpression("document.getElementById('minimap').checkVisibility()"), false);
}

async function assertTheOpenMinimapHasOneRectangleForEachBlockAndOneLineForEachArrow() {
    await resetEditorAndOpenMinimap();
    assert.equal(await countDrawnShapes("#minimapShapes rect"), getChainLength());
    assert.equal(await countDrawnShapes("#minimapShapes path"), getChainLength() - 1);
}

async function assertAClosedMinimapDrawsNothingOnANewDrawing() {
    await resetEditorWithClosedMinimap();
    await setEditorSource(buildChainText() +'\n  B_EXTRA["Extra"]');
    assert.equal(await countDrawnShapes("#minimapShapes *"), 0);
}

async function assertTheOpenMinimapDrawsANewBlock() {
    await resetEditorAndOpenMinimap();
    await setEditorSource(buildChainText() +'\n  B_EXTRA["Extra"]');
    assert.equal(await countDrawnShapes("#minimapShapes rect"), getChainLength() + 1);
}

function registerMinimapOpenCloseTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_minimap_is_closed_until_its_button_is_clicked", assertTheMinimapIsClosedUntilItsButtonIsClicked);
    test("test_the_minimap_button_is_next_to_the_zoom_label_in_one_group", assertTheMinimapButtonIsNextToTheZoomLabelInOneGroup);
    test("test_a_click_on_the_minimap_button_shows_the_map_in_the_bottom_right_corner_of_the_main_view", assertAClickOnTheMinimapButtonShowsTheMapInTheBottomRightCornerOfTheMainView);
    test("test_a_second_click_on_the_minimap_button_closes_the_map", assertASecondClickOnTheMinimapButtonClosesTheMap);
    test("test_the_open_minimap_has_one_rectangle_for_each_block_and_one_line_for_each_arrow", assertTheOpenMinimapHasOneRectangleForEachBlockAndOneLineForEachArrow);
    test("test_a_closed_minimap_draws_nothing_on_a_new_drawing", assertAClosedMinimapDrawsNothingOnANewDrawing);
    test("test_the_open_minimap_draws_a_new_block", assertTheOpenMinimapDrawsANewBlock);
}

describe("minimap open and close", registerMinimapOpenCloseTests);
