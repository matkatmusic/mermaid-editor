import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";

registerBrowserHooks(import.meta.url);

const CHAIN_LENGTH = 30;
const CHAIN_TEXT = ["flowchart TD", ...Array.from({ length: CHAIN_LENGTH }, (_, index) => `  B_${index}["Step ${index}"]`), ...Array.from({ length: CHAIN_LENGTH - 1 }, (_, index) => `  B_${index} --> B_${index + 1}`)].join("\n");

const IS_VIEW_ON_PANE = `(() => {
    const toDiagram = document.querySelector('#diagram svg').getScreenCTM().inverse();
    const pane = document.getElementById('output');
    const paneRect = pane.getBoundingClientRect();
    const corner = new DOMPoint(paneRect.left + pane.clientLeft, paneRect.top + pane.clientTop).matrixTransform(toDiagram);
    const view = document.getElementById('minimapView');
    const expected = [corner.x, corner.y, pane.clientWidth * toDiagram.a, pane.clientHeight * toDiagram.d];
    return ['x', 'y', 'width', 'height'].every((name, index) => Math.abs(Number(view.getAttribute(name)) - expected[index]) < 1);
})()`;

async function startWithClosedMinimap() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await executeExpression("if (!document.getElementById('minimap').hidden) document.getElementById('minimapBtn').click(); document.getElementById('zoomResetBtn').click()");
    await setEditorSource(CHAIN_TEXT);
}

async function startWithOpenMinimap() {
    await startWithClosedMinimap();
    await dispatchClickWithMouse("#minimapBtn");
    await waitForExpression("!document.getElementById('minimap').hidden");
}

function countDrawnShapes(selector: string) {
    return executeExpression<number>(`document.querySelectorAll('${selector}').length`);
}

function readCenterOfMapBlock(index: number) {
    return executeExpression<{ x: number; y: number }>(`(() => { const rect = document.querySelectorAll('#minimapShapes rect')[${index}].getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()`);
}

// The main view shows the block that has this place in the drawing, at its center.
function isBlockCentered(index: number) {
    return `(() => {
        const block = document.querySelectorAll('#diagram g.node')[${index}].getBoundingClientRect();
        const pane = document.getElementById('output');
        const paneRect = pane.getBoundingClientRect();
        const offsetX = block.left + block.width / 2 - (paneRect.left + pane.clientLeft + pane.clientWidth / 2);
        const offsetY = block.top + block.height / 2 - (paneRect.top + pane.clientTop + pane.clientHeight / 2);
        return Math.abs(offsetX) <= 3 && Math.abs(offsetY) <= 3;
    })()`;
}

function sendMouse(type: string, point: { x: number; y: number }) {
    return send("Input.dispatchMouseEvent", { type, ...point, button: "left", buttons: 1, clickCount: 1 });
}

test("test_the_minimap_is_closed_until_its_button_is_clicked", async () => {
    await startWithClosedMinimap();
    assert.equal(await executeExpression("document.getElementById('minimap').checkVisibility()"), false);
    assert.equal(await executeExpression("document.getElementById('minimapBtn').getAttribute('aria-pressed')"), "false");
});

test("test_the_minimap_button_is_next_to_the_zoom_label_in_one_group", async () => {
    await startWithClosedMinimap();
    assert.equal(await executeExpression("document.getElementById('minimapBtn').parentElement.id"), "zoomGroup");
    assert.equal(await executeExpression("document.getElementById('mainZoomControls').parentElement.id"), "zoomGroup");
});

test("test_a_click_on_the_minimap_button_shows_the_map_in_the_bottom_right_corner_of_the_main_view", async () => {
    await startWithOpenMinimap();
    assert.equal(await executeExpression("document.getElementById('minimapBtn').getAttribute('aria-pressed')"), "true");
    const gaps = await executeExpression<{ right: number; bottom: number }>("(() => { const map = document.getElementById('minimap').getBoundingClientRect(); const pane = document.getElementById('output').getBoundingClientRect(); return { right: pane.right - map.right, bottom: pane.bottom - map.bottom }; })()");
    assert.ok(Math.abs(gaps.right - 16) <= 1, JSON.stringify(gaps));
    assert.ok(Math.abs(gaps.bottom - 12) <= 1, JSON.stringify(gaps));
});

test("test_a_second_click_on_the_minimap_button_closes_the_map", async () => {
    await startWithOpenMinimap();
    await dispatchClickWithMouse("#minimapBtn");
    assert.equal(await executeExpression("document.getElementById('minimap').checkVisibility()"), false);
});

test("test_the_open_minimap_has_one_rectangle_for_each_block_and_one_line_for_each_arrow", async () => {
    await startWithOpenMinimap();
    assert.equal(await countDrawnShapes("#minimapShapes rect"), CHAIN_LENGTH);
    assert.equal(await countDrawnShapes("#minimapShapes path"), CHAIN_LENGTH - 1);
});

test("test_a_closed_minimap_draws_nothing_on_a_new_drawing", async () => {
    await startWithClosedMinimap();
    await setEditorSource(CHAIN_TEXT + '\n  B_EXTRA["Extra"]');
    assert.equal(await countDrawnShapes("#minimapShapes *"), 0);
});

test("test_the_open_minimap_draws_a_new_block", async () => {
    await startWithOpenMinimap();
    await setEditorSource(CHAIN_TEXT + '\n  B_EXTRA["Extra"]');
    assert.equal(await countDrawnShapes("#minimapShapes rect"), CHAIN_LENGTH + 1);
});

test("test_the_view_rectangle_covers_the_area_that_the_main_view_shows", async () => {
    await startWithOpenMinimap();
    await waitForExpression(IS_VIEW_ON_PANE);
});

test("test_the_view_rectangle_follows_a_scroll", async () => {
    await startWithOpenMinimap();
    const readViewTop = "Number(document.getElementById('minimapView').getAttribute('y'))";
    const topBefore = await executeExpression<number>(readViewTop);
    await executeExpression("document.getElementById('output').scrollTop += 600");
    await waitForExpression(`${readViewTop} > ${topBefore} + 100`);
    await waitForExpression(IS_VIEW_ON_PANE);
});

test("test_the_view_rectangle_follows_a_zoom", async () => {
    await startWithOpenMinimap();
    const readViewWidth = "Number(document.getElementById('minimapView').getAttribute('width'))";
    const widthBefore = await executeExpression<number>(readViewWidth);
    await executeExpression("document.getElementById('zoomInBtn').click()");
    await waitForExpression(`${readViewWidth} < ${widthBefore}`);
    await waitForExpression(IS_VIEW_ON_PANE);
});

test("test_the_view_rectangle_follows_a_new_window_size", async () => {
    await startWithOpenMinimap();
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
    await waitForExpression(IS_VIEW_ON_PANE);
});

test("test_a_click_on_the_minimap_centers_the_main_view_on_that_point", async () => {
    await startWithOpenMinimap();
    const point = await readCenterOfMapBlock(20);
    await sendMouse("mousePressed", point);
    await sendMouse("mouseReleased", point);
    await waitForExpression(isBlockCentered(20));
});

test("test_a_drag_on_the_minimap_moves_the_main_view", async () => {
    await startWithOpenMinimap();
    await sendMouse("mousePressed", await readCenterOfMapBlock(5));
    const endPoint = await readCenterOfMapBlock(25);
    await sendMouse("mouseMoved", endPoint);
    await sendMouse("mouseReleased", endPoint);
    await waitForExpression(isBlockCentered(25));
});

function readMinimapSizes() {
    return executeExpression<{ panelWidth: number; panelHeight: number; mapWidth: number; mapHeight: number; diagramWidth: number; diagramHeight: number }>(`(() => {
        const panel = document.getElementById('minimap').getBoundingClientRect();
        const map = document.getElementById('minimapDrawing').getBoundingClientRect();
        const viewBox = document.querySelector('#diagram svg').viewBox.baseVal;
        return { panelWidth: panel.width, panelHeight: panel.height, mapWidth: map.width, mapHeight: map.height, diagramWidth: viewBox.width, diagramHeight: viewBox.height };
    })()`);
}

test("test_a_tall_diagram_gives_a_minimap_panel_that_is_narrower_than_high", async () => {
    await startWithOpenMinimap();
    const sizes = await readMinimapSizes();
    assert.ok(sizes.panelWidth < sizes.panelHeight, JSON.stringify(sizes));
});

test("test_a_wide_diagram_gives_the_open_minimap_a_panel_that_is_wider_than_high", async () => {
    await startWithOpenMinimap();
    await setEditorSource(CHAIN_TEXT.replace("flowchart TD", "flowchart LR"));
    const sizes = await readMinimapSizes();
    assert.ok(sizes.panelWidth > sizes.panelHeight, JSON.stringify(sizes));
});

for (const direction of ["TD", "LR"]) {
    test(`test_the_minimap_panel_is_the_scaled_${direction}_diagram_with_6_pixels_around_it`, async () => {
        await startWithOpenMinimap();
        await setEditorSource(CHAIN_TEXT.replace("flowchart TD", `flowchart ${direction}`));
        const sizes = await readMinimapSizes();
        const scale = Math.min(320 / sizes.diagramWidth, 224 / sizes.diagramHeight);
        assert.ok(Math.abs(sizes.mapWidth - sizes.diagramWidth * scale) <= 1, JSON.stringify(sizes));
        assert.ok(Math.abs(sizes.mapHeight - sizes.diagramHeight * scale) <= 1, JSON.stringify(sizes));
        assert.ok(Math.abs(sizes.panelWidth - sizes.mapWidth - 12) <= 1, JSON.stringify(sizes));
        assert.ok(Math.abs(sizes.panelHeight - sizes.mapHeight - 12) <= 1, JSON.stringify(sizes));
    });
}

test("test_a_drawing_smaller_than_the_limit_gives_a_minimap_panel_of_its_own_size_with_6_pixels_around_it", async () => {
    await startWithOpenMinimap();
    await setEditorSource('flowchart TD\n  B_0["Step 0"]');
    const sizes = await readMinimapSizes();
    assert.ok(sizes.diagramWidth < 320, JSON.stringify(sizes));
    assert.ok(sizes.diagramHeight < 224, JSON.stringify(sizes));
    assert.ok(Math.abs(sizes.panelWidth - sizes.diagramWidth - 12) <= 1, JSON.stringify(sizes));
    assert.ok(Math.abs(sizes.panelHeight - sizes.diagramHeight - 12) <= 1, JSON.stringify(sizes));
});

test("test_every_block_and_arrow_of_the_minimap_has_the_same_grey_on_a_darker_grey_panel", async () => {
    await startWithOpenMinimap();
    const colors = await executeExpression<{ panel: string; shapes: string[] }>("(() => ({ panel: getComputedStyle(document.getElementById('minimap')).backgroundColor, shapes: [...new Set([...document.querySelectorAll('#minimapShapes *')].map((each) => getComputedStyle(each).stroke))] }))()");
    assert.equal(await executeExpression("document.body.classList.contains('dark')"), true);
    assert.deepEqual(colors, { panel: "rgb(37, 37, 43)", shapes: ["rgb(95, 95, 102)"] });
});
