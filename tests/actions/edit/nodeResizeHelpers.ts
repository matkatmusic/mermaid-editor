import assert from "node:assert/strict";
// import { executeExpression, send, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, send, waitForRender } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { Modifier } from "../../realInput.ts";

function getBlockAndArrowLines(): string[] {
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
        "  Q_D --> B_END",
    ];
}

// Both sized blocks start above the minimum, so a drag changes only the dragged dimension.
function getSizeLines(): string[] {
    return [
        '%% ==props==: {"blockId":"B_START","width":300,"height":100}',
        '%% ==props==: {"blockId":"Q_CHOICE_A_Y","width":280,"height":90}',
    ];
}

export function getSource(): string {
    return [...getBlockAndArrowLines(), ...getSizeLines()].join("\n");
}

// 25 "0" characters in the page font measure 209.77 px, plus 8 px of padding.
export function getMinimumNodeWidth(): number {
    return 209.77 + 8;
}

// 2 text rows of 24 px each, plus 8 px of padding.
export function getMinimumNodeHeight(): number {
    return 48 + 8;
}

export interface ScreenBox {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(600);
}

// Scrolls the node to the middle of the pane and returns the screen box of its shape.
export async function getNodeScreenBox(id: string): Promise<ScreenBox> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        node.scrollIntoView({ block: 'center', inline: 'center' });
        const box = node.querySelector('rect').getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    })())`));
}

// The size of the node shape in svg units, which are px at 100% zoom.
export async function readNodeSize(id: string): Promise<{ width: number; height: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const box = document.querySelector('#diagram g.node[id*="flowchart-${id}-"] rect').getBBox();
        return { width: box.width, height: box.height };
    })())`));
}

export async function readCursor(): Promise<string> {
    return executeExpression("getComputedStyle(document.getElementById('output')).cursor");
}

async function readSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
}

// The size line of one node, or undefined when the node has none.
export async function readSizeLine(id: string): Promise<string | undefined> {
    const sizeLinePrefix = `%% ==props==: {"blockId":"${id}",`;
    const sizeLines: string[] = [];
    for (const sourceLine of await readSourceLines()) {
        const trimmedLine = sourceLine.trim();
        const isSizeLineOfNode = trimmedLine.startsWith(sizeLinePrefix);
        if (isSizeLineOfNode)
            sizeLines.push(trimmedLine);
    }
    assert.ok(sizeLines.length <= 1, sizeLines.join("|"));
    return sizeLines[0];
}

export async function moveMouse(x: number, y: number, buttons = 0) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, buttons });
}

export async function dispatchMousePress(x: number, y: number, modifiers: number = Modifier.None) {
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1, modifiers });
}

export async function dispatchMouseRelease(x: number, y: number, modifiers: number = Modifier.None) {
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1, modifiers });
    await executeExpression("window.editorActionPromise");
    await waitForRender();
    // await waitMilliseconds(300);
}

export async function dispatchMousePressAndMove(from: { x: number; y: number }, to: { x: number; y: number }, modifiers: number = Modifier.None) {
    await moveMouse(from.x, from.y);
    await dispatchMousePress(from.x, from.y, modifiers);
    await moveMouse((from.x + to.x) / 2, (from.y + to.y) / 2, 1);
    await moveMouse(to.x, to.y, 1);
}

export async function executeMouseDrag(from: { x: number; y: number }, to: { x: number; y: number }, modifiers: number = Modifier.None) {
    await dispatchMousePressAndMove(from, to, modifiers);
    await dispatchMouseRelease(to.x, to.y, modifiers);
}
