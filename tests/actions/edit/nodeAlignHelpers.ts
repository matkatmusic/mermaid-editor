import { executeExpression, send, waitForRender } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";

// eslint-disable-next-line no-restricted-syntax -- five test files import BODY by name, and a change would edit files outside this job
export const BODY = [
    "flowchart TD",
    '  B_START["Start"]',
    '  Q_A{{"Does it work?"}}',
    '  Q_CHOICE_A_Y["Yes"]',
    '  Q_CHOICE_A_N["No"]',
    '  B_END["End"]',
    "  B_START --> Q_A",
    "  Q_A --> Q_CHOICE_A_Y --> B_END",
    "  Q_A --> Q_CHOICE_A_N --> B_END",
].join("\n");

export interface Gaps { left: number; right: number; top: number; bottom: number }

export async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(600);
}

async function readSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
}

export async function readAlignLines(): Promise<string[]> {
    const sourceLines = await readSourceLines();
    const alignLines: string[] = [];
    for (const line of sourceLines) {
        const isAlignLine = line.includes("==props==");
        if (isAlignLine) {
            alignLines.push(line);
        }
    }
    return alignLines;
}

export async function dispatchMouseClickOnAlignButton(attributeName: "justification" | "alignment", value: string) {
    // const center = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const center: { x: number; y: number } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const button = document.querySelector('#nodeAlignRow button[data-${attributeName}="${value}"]');
        button.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = button.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await executeExpression("editorActionPromise");
    await waitForRender();
}

export async function readPressedButtons(): Promise<string[]> {
    return JSON.parse(await executeExpression(`JSON.stringify([...document.querySelectorAll('#nodeAlignRow button[aria-pressed="true"]')].map((button) => button.dataset.justification ?? button.dataset.alignment))`));
}

function getTextBoundsScript(): string {
    return `const walker = document.createTreeWalker(node.querySelector('.nodeLabel'), NodeFilter.SHOW_TEXT);
        const text = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
        while (walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(walker.currentNode);
            const box = range.getBoundingClientRect();
            text.left = Math.min(text.left, box.left);
            text.right = Math.max(text.right, box.right);
            text.top = Math.min(text.top, box.top);
            text.bottom = Math.max(text.bottom, box.bottom);
        }`;
}

// The gaps in px between a node's text lines and its shape edges.
export async function readTextGaps(id: string): Promise<Gaps> {
    const textBoundsScript = getTextBoundsScript();
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        const shape = node.querySelector('rect, polygon').getBoundingClientRect();
        ${textBoundsScript}
        return { left: text.left - shape.left, right: shape.right - text.right, top: text.top - shape.top, bottom: shape.bottom - text.bottom };
    })())`));
}

// The left edge in px of the first and of the last line of text of a node label.
export async function readLineLeftEdges(id: string): Promise<{ first: number; last: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const label = document.querySelector('#diagram g.node[id*="flowchart-${id}-"] .nodeLabel');
        const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
        const lefts = [];
        while (walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(walker.currentNode);
            lefts.push(range.getBoundingClientRect().left);
        }
        return { first: lefts[0], last: lefts[lefts.length - 1] };
    })())`));
}

export async function selectBlockWithMouse(id: string) {
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(300);
}
