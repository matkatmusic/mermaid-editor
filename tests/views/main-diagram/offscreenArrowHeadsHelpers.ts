import { executeExpression, send, waitForTwoFrames } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";

function buildBlockIds(blockCount: number): string[] {
    const ids: string[] = [];
    for (let index = 0; index < blockCount; index++)
        ids.push(`B_N${index}`);
    return ids;
}

// Each block gets a size line, so the chain is tall enough to scroll.
function buildChainSourceWithBackEdge(blockCount: number, backEdgeTargetIndex: number): string {
    const ids = buildBlockIds(blockCount);
    const lines = ["flowchart TD"];
    for (const id of ids)
        lines.push(`  ${id}["Block ${id}"]`);
    lines.push(`  ${ids.join(" --> ")}`);
    lines.push(`  ${ids[ids.length - 1]} --> ${ids[backEdgeTargetIndex]}`);
    for (const id of ids)
        lines.push(`%% ==props==: {"blockId":"${id}","width":160,"height":72}`);
    return lines.join("\n");
}

// A chain of blocks with an edge from the last block back to the first.
export function buildChainSource(blockCount: number) {
    return buildChainSourceWithBackEdge(blockCount, 0);
}

export async function loadChain(blockCount: number) {
    await resetEditorFixture();
    await setEditorSource(buildChainSource(blockCount));
}

export async function setOutputScrollTop(scrollTop: number | "max") {
    const value = scrollTop === "max" ? "output.scrollHeight" : String(scrollTop);
    await executeExpression(`(() => { const output = document.getElementById('output'); output.scrollTop = ${value}; })()`);
    await waitForTwoFrames();
}

// Scrolls so the middle of one edge sits exactly on the bottom edge of the visible area.
export async function moveEdgeMiddleToBottomEdge(edgeDataId: string) {
    await executeExpression(`(() => {
        const output = document.getElementById('output');
        const visibleBottom = output.getBoundingClientRect().top + output.clientTop + output.clientHeight;
        const rect = document.querySelector('#diagram path.flowchart-link[data-id="${edgeDataId}"]').getBoundingClientRect();
        output.scrollTop += rect.top + rect.height / 2 - visibleBottom;
    })()`);
    await waitForTwoFrames();
}

export interface HeadMeasure {
    edgeDataId: string;
    tip: { x: number; y: number };
    base: { x: number; y: number };
    rect: { top: number; bottom: number; left: number; right: number };
    fill: string;
}

export interface HeadReport {
    visible: { top: number; bottom: number; left: number; right: number };
    heads: HeadMeasure[];
    normalMarkerFill: string;
}

function getVisibleAreaScript(): string {
    return `const output = document.getElementById('output');
        const outputRect = output.getBoundingClientRect();
        const left = outputRect.left + output.clientLeft;
        const top = outputRect.top + output.clientTop;`;
}

// Mermaid's arrow path puts the tip at (11.5, 7) and the base middle at (0, 7).
function getHeadsScript(): string {
    return `const toScreen = (matrix, x, y) => { const point = new DOMPoint(x, y).matrixTransform(matrix); return { x: point.x, y: point.y }; };
        const heads = [...document.querySelectorAll('#diagram .offscreen-arrow-head')].map((head) => {
            const matrix = head.getScreenCTM();
            const rect = head.getBoundingClientRect();
            return {
                edgeDataId: head.dataset.edgeId,
                tip: toScreen(matrix, 11.5, 7),
                base: toScreen(matrix, 0, 7),
                rect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
                fill: getComputedStyle(head).fill,
            };
        });`;
}

function getReportScript(): string {
    return `const normalMarkerPath = document.querySelector('#diagram marker path.arrowMarkerPath');
        return {
            visible: { top, bottom: top + output.clientHeight, left, right: left + output.clientWidth },
            heads,
            normalMarkerFill: getComputedStyle(normalMarkerPath).fill,
        };`;
}

export async function measureHeads(): Promise<HeadReport> {
    const script = `JSON.stringify((() => {
        ${getVisibleAreaScript()}
        ${getHeadsScript()}
        ${getReportScript()}
    })())`;
    return JSON.parse(await executeExpression(script));
}

export function findHead(report: HeadReport, edgeDataId: string) {
    for (const head of report.heads) {
        const isWantedHead = head.edgeDataId === edgeDataId;
        if (isWantedHead)
            return head;
    }
    return undefined;
}

export function getTolerancePixels() {
    return 1;
}

export function getNearEdgePixels() {
    return 40;
}

export function getCenteredWithinPixels() {
    return 20;
}

export async function loadChainWithBackEdge(blockCount: number, backEdgeTargetIndex: number) {
    await resetEditorFixture();
    await setEditorSource(buildChainSourceWithBackEdge(blockCount, backEdgeTargetIndex));
}

// Presses and releases the left mouse button at the middle of the extra arrow head of one line.
export async function dispatchMouseClickOnArrowHead(edgeDataId: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const rect = document.querySelector('#diagram .offscreen-arrow-head[data-edge-id="${edgeDataId}"]').getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
}

// Vertical distance in pixels from the middle of one block to the middle of the visible diagram area.
export async function measureBlockDistanceFromCenter(blockId: string): Promise<number> {
    return executeExpression(`(() => {
        const output = document.getElementById('output');
        const outputRect = output.getBoundingClientRect();
        const visibleMiddle = outputRect.top + output.clientTop + output.clientHeight / 2;
        const rect = document.querySelector('#diagram [id*="flowchart-${blockId}-"]').getBoundingClientRect();
        return Math.abs(rect.top + rect.height / 2 - visibleMiddle);
    })()`);
}

export async function dispatchCommandClickWithMouse(x: number, y: number) {
    // Command is modifier 4 in the browser protocol.
    const commandModifier = 4;
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1, modifiers: commandModifier });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1, modifiers: commandModifier });
}
