import assert from "node:assert/strict";
import { executeExpression, send, waitForRender } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";

export function getBody(): string {
    return [
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_A{{"Does it work?"}}',
        '  Q_D{"Diamond?"}',
        '  Q_CHOICE_A_Y["Yes"]',
        '  Q_CHOICE_A_N["No"]',
        '  B_END["End"]',
        "  B_START --> Q_A",
        "  Q_A --> Q_CHOICE_A_Y --> Q_D",
        "  Q_A --> Q_CHOICE_A_N --> B_END",
        // A decision must not lead straight to a block.
        // "  Q_D --> B_END",
    ].join("\n");
}

export function getSource(): string {
    return `${getBody()}\n%% ==props==: {"blockId":"Q_A","width":400,"height":120}`;
}

export interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
}

// The outer box of the hexagon shape in svg units, which are px at 100% zoom.
export async function readHexagonSize(id: string): Promise<{ width: number; height: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const box = document.querySelector('#diagram g.node[id*="flowchart-${id}-"] polygon').getBBox();
        return { width: box.width, height: box.height };
    })())`));
}

export async function getHexagonScreenBox(id: string): Promise<Box> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        node.scrollIntoView({ block: 'center', inline: 'center' });
        const box = node.querySelector('polygon').getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    })())`));
}

export async function readCursor(): Promise<string> {
    return executeExpression("getComputedStyle(document.getElementById('output')).cursor");
}

export async function readSizeLine(id: string): Promise<string | undefined> {
    const lines: string[] = (await executeExpression<string>("codeBox.value")).split("\n");
    const sizeLines: string[] = [];
    for (const line of lines) {
        const trimmedLine = line.trim();
        const isSizeLineOfBlock = trimmedLine.startsWith(`%% ==props==: {"blockId":"${id}",`);
        if (isSizeLineOfBlock) {
            sizeLines.push(trimmedLine);
        }
    }
    assert.ok(sizeLines.length <= 1, sizeLines.join("|"));
    return sizeLines[0];
}

export async function moveMouse(x: number, y: number, buttons = 0) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, buttons });
}

export async function dispatchMouseDrag(from: { x: number; y: number }, to: { x: number; y: number }) {
    await moveMouse(from.x, from.y);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", buttons: 1, clickCount: 1 });
    await moveMouse((from.x + to.x) / 2, (from.y + to.y) / 2, 1);
    await moveMouse(to.x, to.y, 1);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", buttons: 0, clickCount: 1 });
    await executeExpression("window.editorActionPromise");
    await waitForRender();
}
