import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression, waitMilliseconds } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../real-input.ts";

interface MainDiagramMeasurement {
    labelTop: number;
    labelBottom: number;
    nodeTop: number;
    nodeBottom: number;
    codeTops: number[];
    codeTexts: string[];
    nodeText: string;
    fontFamily: string;
    backgroundColor: string;
    paddingLeft: number;
    codeRights: number[];
    nodeRight: number;
    codeLefts: number[];
    nodeLeft: number;
}

interface PhoneDiagramMeasurement {
    codeTexts: string[];
    blockText: string;
    fontFamily: string;
    backgroundColor: string;
}

interface LoneBacktickMeasurement {
    codeCount: number;
    nodeText: string;
}

function getBacktickSource(): string {
    return 'flowchart TD\n  B_A["Use `bytes` and `count` here"]\n  B_B["It`s a lone backtick"]\n  B_A --> B_B';
}

async function loadBacktickDiagram() {
    await resetEditorFixture();
    await setEditorSource(getBacktickSource());
    // await waitMilliseconds(500);
}

async function measureMainDiagramCodeSpan(): Promise<MainDiagramMeasurement> {
    // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram [id*="flowchart-B_A-"]');
        const codes = [...node.querySelectorAll('code')];
        const style = getComputedStyle(codes[0]);
        const nodeRect = node.querySelector('rect').getBoundingClientRect();
        const labelRect = node.querySelector('.nodeLabel').getBoundingClientRect();
        return { labelTop: labelRect.top, labelBottom: labelRect.bottom, nodeTop: nodeRect.top, nodeBottom: nodeRect.bottom, codeTops: codes.map((code) => code.getBoundingClientRect().top), codeTexts: codes.map((code) => code.textContent), nodeText: node.textContent.trim(), fontFamily: style.fontFamily, backgroundColor: style.backgroundColor, paddingLeft: parseFloat(style.paddingLeft), codeRights: codes.map((code) => code.getBoundingClientRect().right), nodeRight: nodeRect.right, codeLefts: codes.map((code) => code.getBoundingClientRect().left), nodeLeft: nodeRect.left };
    })())`));
}

function assertCodeSpanLooksLikeCode(measured: MainDiagramMeasurement) {
    assert.deepEqual(measured.codeTexts, ["bytes", "count"]);
    assert.equal(measured.nodeText, "Use bytes and count here");
    assert.ok(measured.fontFamily.includes("monospace"), measured.fontFamily);
    assert.notEqual(measured.backgroundColor, "rgba(0, 0, 0, 0)");
    assert.ok(measured.paddingLeft > 0);
}

function assertLabelAndCodeStayInsideNode(measured: MainDiagramMeasurement) {
    const labelStartsInsideNode = measured.labelTop >= measured.nodeTop;
    const labelEndsInsideNode = measured.labelBottom <= measured.nodeBottom;
    assert.ok(labelStartsInsideNode && labelEndsInsideNode, `label ${measured.labelTop}-${measured.labelBottom}px, node ${measured.nodeTop}-${measured.nodeBottom}px`);
    for (const right of measured.codeRights)
        assert.ok(right <= measured.nodeRight, `code right ${right}px, node right ${measured.nodeRight}px`);
    for (const left of measured.codeLefts)
        assert.ok(left >= measured.nodeLeft, `code left ${left}px, node left ${measured.nodeLeft}px`);
}

async function assertMainDiagramShowsBackticksAsCodeSpan() {
    await loadBacktickDiagram();
    const measured = await measureMainDiagramCodeSpan();
    console.log(`MEASURED main diagram code span: ${JSON.stringify(measured)}`);
    assertCodeSpanLooksLikeCode(measured);
    assertLabelAndCodeStayInsideNode(measured);
}

async function measureLoneBacktickNode(): Promise<LoneBacktickMeasurement> {
    // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram [id*="flowchart-B_B-"]');
        return { codeCount: node.querySelectorAll('code').length, nodeText: node.textContent.trim() };
    })())`));
}

async function assertSingleBacktickStaysAsItIs() {
    await loadBacktickDiagram();
    const measured = await measureLoneBacktickNode();
    assert.equal(measured.codeCount, 0);
    assert.equal(measured.nodeText, "It`s a lone backtick");
}

async function assertFileAndNodeTextBoxKeepRawBackticks() {
    await loadBacktickDiagram();
    // assert.ok((await executeExpression("codeBox.value")).includes('B_A["Use `bytes` and `count` here"]'));
    assert.ok((await executeExpression<string>("codeBox.value")).includes('B_A["Use `bytes` and `count` here"]'));
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "Use `bytes` and `count` here");
}

async function measurePhoneDiagramCodeSpan(): Promise<PhoneDiagramMeasurement> {
    // await waitMilliseconds(500);
    // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const block = document.querySelector('#phoneDiagram [data-node-id="B_A"]');
        const codes = [...block.querySelectorAll('code')];
        const style = getComputedStyle(codes[0]);
        // return { codeTexts: codes.map((code) => code.textContent), blockText: block.textContent, fontFamily: style.fontFamily, backgroundColor: style.backgroundColor };
        return { codeTexts: codes.map((code) => code.textContent), blockText: block.querySelector('span').textContent, fontFamily: style.fontFamily, backgroundColor: style.backgroundColor };
    })())`));
}

async function assertPhoneViewShowsBackticksAsCodeSpan() {
    await loadBacktickDiagram();
    await dispatchMouseClickOnNode("B_A");
    const measured = await measurePhoneDiagramCodeSpan();
    assert.deepEqual(measured.codeTexts, ["bytes", "count"]);
    assert.equal(measured.blockText, "Use bytes and count here");
    assert.ok(measured.fontFamily.includes("monospace"), measured.fontFamily);
    assert.notEqual(measured.backgroundColor, "rgba(0, 0, 0, 0)");
}

function registerBacktickCodeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_main_diagram_shows_text_in_backticks_as_a_code_span_without_the_backticks", assertMainDiagramShowsBackticksAsCodeSpan);
    test("test_a_single_backtick_without_a_partner_stays_as_it_is", assertSingleBacktickStaysAsItIs);
    test("test_the_file_and_the_node_text_box_keep_the_raw_backticks", assertFileAndNodeTextBoxKeepRawBackticks);
    test("test_phone_view_shows_text_in_backticks_as_a_code_span_without_the_backticks", assertPhoneViewShowsBackticksAsCodeSpan);
}

describe("backtick code", registerBacktickCodeTests);
