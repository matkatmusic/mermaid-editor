import { executeExpression } from "../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
export function getSixtyCharacters(): string {
    const repeatedWords = "abcdefghi ".repeat(6);
    const trimmedWords = repeatedWords.trim();
    return trimmedWords.padEnd(60, "x");
}
export function getHundredCharacters(): string {
    const repeatedWords = "abcdefghi ".repeat(10);
    const trimmedWords = repeatedWords.trim();
    return trimmedWords.padEnd(100, "x");
}
export function getMinimumPaddingPx(): number {
    return 3;
}
export function getMaximumPaddingPx(): number {
    return 5;
}
export function getTolerancePx(): number {
    return 1;
}
export async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(600);
}
export function buildSource(label: string, extraLines: string[] = []) {
    return ["flowchart TD", `  B_ONE["${label}"]`, '  B_TWO["Two"]', "  B_ONE --> B_TWO", ...extraLines].join("\n");
}
export interface Measured {
    box: { left: number; right: number; top: number; bottom: number; width: number; height: number };
    text: { left: number; right: number; top: number; bottom: number; width: number; height: number };
    textLines: Measured["box"];
    lineCount: number;
    columnWidthPx: number;
}
function buildFindShapeAndLabelScript(id: string, shapeTag: string): string {
    return `
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        const shapeBox = node.querySelector('${shapeTag}').getBoundingClientRect();
        const label = node.querySelector('.nodeLabel');
    `;
}
function buildStartLineRangesScript(): string {
    return `
        const lineTops = new Set();
        let left = Infinity, right = -Infinity;
        const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    `;
}
function buildLoopOverLineRangesScript(): string {
    return `
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(current);
            for (const rect of range.getClientRects()) {
                if (rect.width === 0)
                    continue;
                lineTops.add(Math.round(rect.top));
                left = Math.min(left, rect.left);
                right = Math.max(right, rect.right);
            }
        }
    `;
}
function buildMeasureLineRangesScript(): string {
    const startLineRangesScript = buildStartLineRangesScript();
    const loopOverLineRangesScript = buildLoopOverLineRangesScript();
    return startLineRangesScript + loopOverLineRangesScript;
}
function buildMeasureColumnWidthScript(): string {
    return `
        const labelBox = label.querySelector('div').getBoundingClientRect();
        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;visibility:hidden;width:80ch';
        label.appendChild(probe);
        const columnWidthPx = probe.getBoundingClientRect().width;
        probe.remove();
    `;
}
function buildReturnMeasurementScript(): string {
    return `
        const toBox = (l, r, t, b) => ({ left: l, right: r, top: t, bottom: b, width: r - l, height: b - t });
        return {
            box: toBox(shapeBox.left, shapeBox.right, shapeBox.top, shapeBox.bottom),
            text: toBox(labelBox.left, labelBox.right, labelBox.top, labelBox.bottom),
            textLines: toBox(left, right, labelBox.top, labelBox.bottom),
            lineCount: lineTops.size,
            columnWidthPx,
        };
    `;
}
// The text box is the label box. It is as wide as its longest line.
// The box is the node shape.
export async function measureNode(id: string, shapeTag: string): Promise<Measured> {
    const findShapeAndLabelScript = buildFindShapeAndLabelScript(id, shapeTag);
    const measureLineRangesScript = buildMeasureLineRangesScript();
    const measureColumnWidthScript = buildMeasureColumnWidthScript();
    const returnMeasurementScript = buildReturnMeasurementScript();
    const expression = `JSON.stringify((() => {${findShapeAndLabelScript}${measureLineRangesScript}${measureColumnWidthScript}${returnMeasurementScript}})())`;
    return JSON.parse(await executeExpression(expression));
}
