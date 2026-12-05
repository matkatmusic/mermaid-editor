import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../cdp.ts";
import { executeExpression } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../real-input.ts";

interface TextRect {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

interface MainDiagramMeasurement {
    box: TextRect;
    textRects: TextRect[];
    codeCount: number;
    text: string;
    labelScrollWidth: number;
    labelClientWidth: number;
}

interface PhoneBlockMeasurement {
    box: { left: number; right: number };
    textRects: TextRect[];
    scrollWidth: number;
    clientWidth: number;
    codeCount: number;
}

// Fraction of a pixel that the browser may round away.
function getToleranceInPixels(): number {
    return 1;
}

// The label of line 313 of puzzle-solver-rules.mmd; \n is a literal backslash and the letter n.
function createFixtureSource(): string {
    const label = "Add the git commits that changed `F` to the puzzle, newest first, after node 0 (a delete commit means absent)\\n`puzzle = addCommits(puzzle, repo, commitHash);`";
    return ["flowchart TD", '  B_START["Start"]', `  B_PUZZLE_ADD_GIT_COMMITS["${label}"]`, "  B_START --> B_PUZZLE_ADD_GIT_COMMITS"].join("\n");
}

async function loadFixture() {
    await resetEditorFixture();
    await setEditorSource(createFixtureSource());
    // await waitMilliseconds(500);
}

function getCollectTextRectsScript(): string {
    return `const collectTextRects = (root) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const textRects = [];
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            if (!current.data.trim())
                continue;
            const range = document.createRange();
            range.selectNodeContents(current);
            for (const rect of range.getClientRects())
                textRects.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
        }
        return textRects;
    };`;
}

function getMainDiagramScript(): string {
    return `JSON.stringify((() => {
        ${getCollectTextRectsScript()}
        const node = document.querySelector('#diagram [id*="flowchart-B_PUZZLE_ADD_GIT_COMMITS-"]');
        const box = node.querySelector('rect').getBoundingClientRect();
        const label = node.querySelector('.nodeLabel');
        return { box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom }, textRects: collectTextRects(label), codeCount: node.querySelectorAll('code').length, text: node.textContent.trim(), labelScrollWidth: label.scrollWidth, labelClientWidth: label.clientWidth };
    })())`;
}

function getPhoneBlockScript(): string {
    return `JSON.stringify((() => {
        ${getCollectTextRectsScript()}
        const block = document.querySelector('#phoneDiagram [data-node-id="B_PUZZLE_ADD_GIT_COMMITS"]');
        const box = block.getBoundingClientRect();
        return { box: { left: box.left, right: box.right }, textRects: collectTextRects(block), scrollWidth: block.scrollWidth, clientWidth: block.clientWidth, codeCount: block.querySelectorAll('code').length };
    })())`;
}

async function measureMainDiagram(): Promise<MainDiagramMeasurement> {
    // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression<string>(getMainDiagramScript()));
}

async function measurePhoneBlock(): Promise<PhoneBlockMeasurement> {
    // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression<string>(getPhoneBlockScript()));
}

function computeTextExtents(textRects: TextRect[]) {
    let maxRight = -Infinity;
    let minLeft = Infinity;
    let maxBottom = -Infinity;
    let minTop = Infinity;
    for (const rect of textRects) {
        maxRight = Math.max(maxRight, rect.right);
        minLeft = Math.min(minLeft, rect.left);
        maxBottom = Math.max(maxBottom, rect.bottom);
        minTop = Math.min(minTop, rect.top);
    }
    return { maxRight, minLeft, maxBottom, minTop };
}

function logMainDiagramFit(measured: MainDiagramMeasurement) {
    const extents = computeTextExtents(measured.textRects);
    // console.log(`MEASURED main diagram fit: ${JSON.stringify({ box: measured.box, rectCount: measured.textRects.length, maxRight: Math.max(...measured.textRects.map((rect: any) => rect.right)), ...
    console.log(`MEASURED main diagram fit: ${JSON.stringify({ box: measured.box, rectCount: measured.textRects.length, ...extents, labelScrollWidth: measured.labelScrollWidth, labelClientWidth: measured.labelClientWidth })}`);
}

function logPhoneBlockFit(measured: PhoneBlockMeasurement) {
    const extents = computeTextExtents(measured.textRects);
    // console.log(`MEASURED phone fit: ${JSON.stringify({ box: measured.box, maxRight: Math.max(...measured.textRects.map((rect: any) => rect.right)), ...
    console.log(`MEASURED phone fit: ${JSON.stringify({ box: measured.box, maxRight: extents.maxRight, minLeft: extents.minLeft, scrollWidth: measured.scrollWidth, clientWidth: measured.clientWidth })}`);
}

function assertMainDiagramTextInsideBox(measured: MainDiagramMeasurement) {
    const tolerancePx = getToleranceInPixels();
    for (const rect of measured.textRects) {
        assert.ok(rect.right <= measured.box.right + tolerancePx, `text right ${rect.right}px, node right ${measured.box.right}px`);
        assert.ok(rect.left >= measured.box.left - tolerancePx, `text left ${rect.left}px, node left ${measured.box.left}px`);
        assert.ok(rect.top >= measured.box.top - tolerancePx, `text top ${rect.top}px, node top ${measured.box.top}px`);
        assert.ok(rect.bottom <= measured.box.bottom + tolerancePx, `text bottom ${rect.bottom}px, node bottom ${measured.box.bottom}px`);
    }
}

function assertPhoneBlockTextInsideBox(measured: PhoneBlockMeasurement) {
    const tolerancePx = getToleranceInPixels();
    for (const rect of measured.textRects) {
        assert.ok(rect.right <= measured.box.right + tolerancePx, `text right ${rect.right}px, block right ${measured.box.right}px`);
        assert.ok(rect.left >= measured.box.left - tolerancePx, `text left ${rect.left}px, block left ${measured.box.left}px`);
    }
}

async function assertMainDiagramLabelTextSitsInsideNodeBox() {
    await loadFixture();
    const measured = await measureMainDiagram();
    logMainDiagramFit(measured);
    assert.equal(measured.codeCount, 2);
    assert.ok(!measured.text.includes("`"));
    assert.ok(measured.textRects.length > 2);
    assertMainDiagramTextInsideBox(measured);
    assert.ok(measured.labelScrollWidth <= measured.labelClientWidth + getToleranceInPixels(), `label scrollWidth ${measured.labelScrollWidth}px, clientWidth ${measured.labelClientWidth}px`);
}

async function assertPhoneBlockTextSitsInsideBlock() {
    await loadFixture();
    await dispatchMouseClickOnNode("B_PUZZLE_ADD_GIT_COMMITS");
    // await waitMilliseconds(500);
    const measured = await measurePhoneBlock();
    logPhoneBlockFit(measured);
    assert.equal(measured.codeCount, 2);
    assertPhoneBlockTextInsideBox(measured);
    assert.ok(measured.scrollWidth <= measured.clientWidth + getToleranceInPixels(), `scrollWidth ${measured.scrollWidth}px, clientWidth ${measured.clientWidth}px`);
}

function registerBacktickCodeFitTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_main_diagram_label_text_sits_inside_the_node_box_with_code_spans", assertMainDiagramLabelTextSitsInsideNodeBox);
    test("test_phone_block_text_sits_inside_the_block_with_code_spans", assertPhoneBlockTextSitsInsideBlock);
}

describe("backtick code fit", registerBacktickCodeFitTests);
