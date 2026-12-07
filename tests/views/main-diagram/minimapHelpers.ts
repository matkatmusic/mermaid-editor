import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchClickWithMouse } from "../../filteredRouteViewHelpers.ts";

export function getChainLength() {
    return 30;
}

function buildChainBlockLine(_unused: unknown, index: number) {
    return `  B_${index}["Step ${index}"]`;
}

function buildChainArrowLine(_unused: unknown, index: number) {
    return `  B_${index} --> B_${index + 1}`;
}

export function buildChainText() {
    const chainLength = getChainLength();
    return ["flowchart TD", ...Array.from({ length: chainLength }, buildChainBlockLine), ...Array.from({ length: chainLength - 1 }, buildChainArrowLine)].join("\n");
}

export function getIsViewOnPaneExpression() {
    return `(() => {
    const toDiagram = document.querySelector('#diagram svg').getScreenCTM().inverse();
    const pane = document.getElementById('output');
    const paneRect = pane.getBoundingClientRect();
    const corner = new DOMPoint(paneRect.left + pane.clientLeft, paneRect.top + pane.clientTop).matrixTransform(toDiagram);
    const view = document.getElementById('minimapView');
    const expected = [corner.x, corner.y, pane.clientWidth * toDiagram.a, pane.clientHeight * toDiagram.d];
    return ['x', 'y', 'width', 'height'].every((name, index) => Math.abs(Number(view.getAttribute(name)) - expected[index]) < 1);
})()`;
}

export async function resetEditorWithClosedMinimap() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await executeExpression("if (!document.getElementById('minimap').hidden) document.getElementById('minimapBtn').click(); document.getElementById('zoomResetBtn').click()");
    await setEditorSource(buildChainText());
}

export async function resetEditorAndOpenMinimap() {
    await resetEditorWithClosedMinimap();
    await dispatchClickWithMouse("#minimapBtn");
    await waitForExpression("!document.getElementById('minimap').hidden");
}

export function countDrawnShapes(selector: string) {
    return executeExpression<number>(`document.querySelectorAll('${selector}').length`);
}

export function readCenterOfMapBlock(index: number) {
    return executeExpression<{ x: number; y: number }>(`(() => { const rect = document.querySelectorAll('#minimapShapes rect')[${index}].getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()`);
}

// The main view shows the block that has this place in the drawing, at its center.
export function isBlockCentered(index: number) {
    return `(() => {
        const block = document.querySelectorAll('#diagram g.node')[${index}].getBoundingClientRect();
        const pane = document.getElementById('output');
        const paneRect = pane.getBoundingClientRect();
        const offsetX = block.left + block.width / 2 - (paneRect.left + pane.clientLeft + pane.clientWidth / 2);
        const offsetY = block.top + block.height / 2 - (paneRect.top + pane.clientTop + pane.clientHeight / 2);
        return Math.abs(offsetX) <= 3 && Math.abs(offsetY) <= 3;
    })()`;
}

export function sendMouse(type: string, point: { x: number; y: number }) {
    return send("Input.dispatchMouseEvent", { type, ...point, button: "left", buttons: 1, clickCount: 1 });
}

export function readMinimapSizes() {
    return executeExpression<{ panelWidth: number; panelHeight: number; mapWidth: number; mapHeight: number; diagramWidth: number; diagramHeight: number }>(`(() => {
        const panel = document.getElementById('minimap').getBoundingClientRect();
        const map = document.getElementById('minimapDrawing').getBoundingClientRect();
        const viewBox = document.querySelector('#diagram svg').viewBox.baseVal;
        return { panelWidth: panel.width, panelHeight: panel.height, mapWidth: map.width, mapHeight: map.height, diagramWidth: viewBox.width, diagramHeight: viewBox.height };
    })()`);
}
