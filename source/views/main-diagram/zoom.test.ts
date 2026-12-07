import { expect, mock, test } from "bun:test";

import { createFakeZoomPage } from "./zoomTestFakes.ts";
import type { FakeZoomPage } from "./zoomTestFakes.ts";

function createFakeNothingModule(exportName: string) {
    return { [exportName]: () => undefined };
}

function createFakeDiagramSelector(fakePage: FakeZoomPage) {
    function findFakeDiagramElement(selector: string) {
        if (selector === "svg")
            return fakePage.svg;
        for (const [id, rect] of Object.entries(fakePage.nodeRects)) {
            if (selector === '[id*="flowchart-' + id + '-"]')
                return { getBoundingClientRect: () => rect };
        }
        return null;
    }
    return findFakeDiagramElement;
}

function installZoomMocks(fakePage: FakeZoomPage) {
    function createFakeDomModule() {
        return { diagramBox: { querySelector: createFakeDiagramSelector(fakePage) }, outputBox: fakePage.outputBox };
    }
    function createFakeEditorActionsModule() {
        return { selectEditorNode: (id: string) => fakePage.selectedIds.push(id) };
    }
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../actions/edit/editor-actions.ts", createFakeEditorActionsModule);
    mock.module("./offscreenArrowHeads.ts", createFakeNothingModule.bind(null, "updateOffscreenArrowHeads"));
    mock.module("./minimap.ts", createFakeNothingModule.bind(null, "updateMinimapView"));
    mock.module("../header-bar/zoomControls.ts", createFakeNothingModule.bind(null, "updateZoomControls"));
}

async function loadZoomWithFakePage(fakePage: FakeZoomPage) {
    const state = { diagramScale: null as number | null, mainZoomPercent: 100 };
    function createFakeStateModule() {
        return { state };
    }
    installZoomMocks(fakePage);
    mock.module("../../app/state.ts", createFakeStateModule);
    const zoomModule = await import("./zoom.ts");
    return { zoomModule, state };
}

function createFakeGraph(nodeIds: string[], edgeTargets: string[]) {
    const nodeEntries: [string, { id: string }][] = [];
    for (const id of nodeIds)
        nodeEntries.push([id, { id }]);
    const nodes = new Map(nodeEntries);
    const edges: { to: string }[] = [];
    for (const to of edgeTargets)
        edges.push({ to });
    return { lines: [], nodes, edges, allEdges: edges } as never;
}

async function test_applyMainZoom_sizes_the_svg_from_scale_and_zoom_percent() {
    // Scenario: the svg width and height follow the viewBox, the scale, and the zoom percent.
    // Steps: the viewBox is 100 by 50, the scale is 2, and the zoom is 150 percent.
    const fakePage = createFakeZoomPage();
    const { zoomModule, state } = await loadZoomWithFakePage(fakePage);
    state.diagramScale = 2;
    state.mainZoomPercent = 150;
    // the zoom runs without keeping the viewport center.
    zoomModule.applyMainZoom(false);
    // the svg is 300 by 150 pixels.
    expect(fakePage.svg.style.width).toBe("300px");
    expect(fakePage.svg.style.height).toBe("150px");
}

async function test_applyMainZoom_keeps_the_viewport_center_over_the_same_spot() {
    // Scenario: when the svg grows to 800 by 400, the same spot stays at the center.
    // Steps: the svg is 400 by 200 pixels and the view is scrolled to 100,50.
    const fakePage = createFakeZoomPage();
    fakePage.outputBox.scrollLeft = 100;
    fakePage.outputBox.scrollTop = 50;
    fakePage.svg.getBoundingClientRect = () => ({ left: -100, top: -50, width: 400, height: 200 });
    const { zoomModule, state } = await loadZoomWithFakePage(fakePage);
    state.diagramScale = 4;
    state.mainZoomPercent = 200;
    zoomModule.applyMainZoom(true);
    // the new scroll is center times growth minus half the view: (200 * 2) - 100.
    expect(fakePage.outputBox.scrollLeft).toBe(300);
    expect(fakePage.outputBox.scrollTop).toBe(150);
}

async function test_applyMainViewport_selects_the_first_block_that_no_arrow_reaches() {
    // Scenario: with no saved selected block, the first starting block is selected and centered.
    // Steps: blocks A, B, C exist and an arrow reaches A, so B is the first starting block.
    const fakePage = createFakeZoomPage();
    fakePage.nodeRects["B"] = { left: 500, top: 300, width: 40, height: 20 };
    const { zoomModule } = await loadZoomWithFakePage(fakePage);
    const graph = createFakeGraph(["A", "B", "C"], ["A"]);
    // the viewport applies with no saved metadata.
    zoomModule.applyMainViewport(null, graph);
    // block B is selected and the view centers on B.
    // the scroll is 500 + 20 - 100 and 300 + 10 - 50.
    expect(fakePage.selectedIds).toEqual(["B"]);
    expect(fakePage.outputBox.scrollLeft).toBe(420);
    expect(fakePage.outputBox.scrollTop).toBe(260);
}

async function test_applyMainViewport_uses_the_saved_scroll_when_both_values_exist() {
    // Scenario: a saved selected block with a saved left and top scroll is restored as it is.
    // Steps: block A is the saved selected block and the saved scroll is 70,80.
    const fakePage = createFakeZoomPage();
    fakePage.nodeRects["A"] = { left: 900, top: 900, width: 40, height: 20 };
    const { zoomModule } = await loadZoomWithFakePage(fakePage);
    const graph = createFakeGraph(["A"], []);
    // the viewport applies with that metadata.
    zoomModule.applyMainViewport({ lastSelectedNodeId: "A", outputScrollLeft: 70, outputScrollTop: 80 } as never, graph);
    // the scroll is 70,80 and no block is selected.
    expect(fakePage.outputBox.scrollLeft).toBe(70);
    expect(fakePage.outputBox.scrollTop).toBe(80);
    expect(fakePage.selectedIds).toEqual([]);
}

async function test_applyMainViewport_scrolls_to_the_first_block_for_the_missing_saved_scroll_value() {
    // Scenario: with a saved top scroll only, the left scroll goes to the first block.
    // Steps: block A is the saved selected block and the saved top scroll is 80.
    // Block A sits at left 500, width 40.
    const fakePage = createFakeZoomPage();
    fakePage.nodeRects["A"] = { left: 500, top: 300, width: 40, height: 20 };
    const { zoomModule } = await loadZoomWithFakePage(fakePage);
    const graph = createFakeGraph(["A"], []);
    // the viewport applies with that metadata.
    zoomModule.applyMainViewport({ lastSelectedNodeId: "A", outputScrollTop: 80 } as never, graph);
    // the left scroll is 500 + 20 - 100 and the top scroll stays 80.
    expect(fakePage.outputBox.scrollLeft).toBe(420);
    expect(fakePage.outputBox.scrollTop).toBe(80);
}

async function test_moveNodeToViewportCenter_scrolls_the_node_to_the_middle() {
    // Scenario: the container scrolls so the node center sits at the container center.
    // Steps: the node is at 500,300 with size 40 by 20.
    // The container is 200 by 100 at 0,0.
    const fakePage = createFakeZoomPage();
    fakePage.nodeRects["N"] = { left: 500, top: 300, width: 40, height: 20 };
    const { zoomModule } = await loadZoomWithFakePage(fakePage);
    const fakeDiagram = { querySelector: () => ({ getBoundingClientRect: () => fakePage.nodeRects["N"] }) };
    // the move runs.
    zoomModule.moveNodeToViewportCenter(fakePage.outputBox as never, fakeDiagram as never, "N");
    // the scroll is 520 - 100 and 310 - 50.
    expect(fakePage.outputBox.scrollLeft).toBe(420);
    expect(fakePage.outputBox.scrollTop).toBe(260);
}

test("test_applyMainZoom_sizes_the_svg_from_scale_and_zoom_percent", test_applyMainZoom_sizes_the_svg_from_scale_and_zoom_percent);
test("test_applyMainZoom_keeps_the_viewport_center_over_the_same_spot", test_applyMainZoom_keeps_the_viewport_center_over_the_same_spot);
test("test_applyMainViewport_selects_the_first_block_that_no_arrow_reaches", test_applyMainViewport_selects_the_first_block_that_no_arrow_reaches);
test("test_applyMainViewport_uses_the_saved_scroll_when_both_values_exist", test_applyMainViewport_uses_the_saved_scroll_when_both_values_exist);
test("test_applyMainViewport_scrolls_to_the_first_block_for_the_missing_saved_scroll_value", test_applyMainViewport_scrolls_to_the_first_block_for_the_missing_saved_scroll_value);
test("test_moveNodeToViewportCenter_scrolls_the_node_to_the_middle", test_moveNodeToViewportCenter_scrolls_the_node_to_the_middle);
