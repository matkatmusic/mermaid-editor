import assert from "node:assert/strict";
import { executeExpression } from "../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../editorHelpers.ts";
// In the .mmd file, #96; is a backtick and <br/> is a line break.
export function getFence(): string {
    return "#96;#96;#96;";
}
export function getLongIntro(): string {
    return "An introduction line that is longer than every code line";
}
export function getCodeLabel(): string {
    const fence = getFence();
    return [getLongIntro(), fence, "if (a) {", "  go();", "}", fence, "Outro"].join("<br/>");
}
export function getTolerancePx(): number {
    return 1.5;
}
export function getCodePaddingPx(): number {
    return 4;
}
export async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
}
export function buildRectSource(label: string, extraLines: string[] = []) {
    return ["flowchart TD", `  B_ONE["${label}"]`, '  B_TWO["Two"]', "  B_ONE --> B_TWO", ...extraLines].join("\n");
}
export function buildHexagonSource(label: string, extraLines: string[] = []) {
    return ["flowchart TD", `  Q_ONE{{"${label}"}}`, '  B_TWO["Two"]', '  Q_CHOICE_ONE_GO["Go"]', "  Q_ONE --> Q_CHOICE_ONE_GO --> B_TWO", ...extraLines].join("\n");
}
export interface MainMeasure {
    codeCount: number;
    code: { display: string; textAlign: string; whiteSpace: string; fontFamily: string; text: string; left: number; right: number; top: number; bottom: number } | null;
    nodeText: string;
    labelLeft: number;
    lineLefts: number[];
    box: { left: number; right: number; top: number; bottom: number };
    textRects: { left: number; right: number; top: number; bottom: number }[];
}
export interface PhoneMeasure { codeCount: number; display: string; textAlign: string; whiteSpace: string; text: string; blockText: string }
function buildNodeLookupScript(id: string, shapeTag: string) {
    return `const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        const box = node.querySelector('${shapeTag}').getBoundingClientRect();
        const codes = [...node.querySelectorAll('code')];
        const first = codes[0];`;
}
function buildLineLeftsScript() {
    return `const walker = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
            for (let current = walker.nextNode(); current; current = walker.nextNode()) {
                const range = document.createRange();
                range.selectNodeContents(current);
                lineLefts.push(range.getBoundingClientRect().left);
            }`;
}
function buildCodeMeasureScript() {
    return `let code = null;
        const lineLefts = [];
        if (first) {
            const style = getComputedStyle(first);
            const rect = first.getBoundingClientRect();
            code = { display: style.display, textAlign: style.textAlign, whiteSpace: style.whiteSpace, fontFamily: style.fontFamily, text: first.innerText, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
            ${buildLineLeftsScript()}
        }`;
}
function buildTextRectsScript() {
    return `const textRects = [];
        const walker = document.createTreeWalker(node.querySelector('.nodeLabel'), NodeFilter.SHOW_TEXT);
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            if (!current.data.trim())
                continue;
            const range = document.createRange();
            range.selectNodeContents(current);
            for (const rect of range.getClientRects())
                textRects.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
        }`;
}
function buildResultScript() {
    return `const wrapper = first ? first.parentElement : node.querySelector('.nodeLabel');
        return {
            codeCount: codes.length,
            code,
            nodeText: node.querySelector('.nodeLabel').innerText,
            labelLeft: wrapper.getBoundingClientRect().left,
            lineLefts,
            box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
            textRects,
        };`;
}
function buildMeasureMainNodeExpression(id: string, shapeTag: string) {
    return `JSON.stringify((() => {
        ${buildNodeLookupScript(id, shapeTag)}
        ${buildCodeMeasureScript()}
        ${buildTextRectsScript()}
        ${buildResultScript()}
    })())`;
}
export async function measureMainNode(id: string, shapeTag: string): Promise<MainMeasure> {
    return JSON.parse(await executeExpression<string>(buildMeasureMainNodeExpression(id, shapeTag)));
}
export function assertTextInsideBox(measured: MainMeasure) {
    assert.ok(measured.textRects.length > 0, JSON.stringify(measured));
    const tolerancePx = getTolerancePx();
    for (const rect of measured.textRects) {
        assert.ok(rect.left >= measured.box.left - tolerancePx, `text left ${rect.left}, box left ${measured.box.left}`);
        assert.ok(rect.right <= measured.box.right + tolerancePx, `text right ${rect.right}, box right ${measured.box.right}`);
        assert.ok(rect.top >= measured.box.top - tolerancePx, `text top ${rect.top}, box top ${measured.box.top}`);
        assert.ok(rect.bottom <= measured.box.bottom + tolerancePx, `text bottom ${rect.bottom}, box bottom ${measured.box.bottom}`);
    }
}
