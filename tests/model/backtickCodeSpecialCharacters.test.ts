import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression, waitMilliseconds } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../real-input.ts";

function getCodeTexts(): Record<string, string> {
    return {
        B_TEMPLATE: "vector<int>",
        B_LESS_NO_SPACE: "a<b",
        B_LESS_SPACE: "i < n",
        B_AND: "a && b",
        B_GREATER: "x > 0",
    };
}

function buildSource(): string {
    const codeTexts = getCodeTexts();
    const nodeLines: string[] = [];
    for (const [id, codeText] of Object.entries(codeTexts)) {
        nodeLines.push(`  ${id}["Use \`${codeText}\` here"]`);
    }
    const sourceLines = [
        "flowchart TD",
        '  B_START["Start"]',
        ...nodeLines,
        `  ${["B_START", ...Object.keys(codeTexts)].join(" --> ")}`,
    ];
    return sourceLines.join("\n");
}

async function loadFixture() {
    await resetEditorFixture();
    await setEditorSource(buildSource());
    // await waitMilliseconds(500);
}

async function assertMainDiagramCodeSpans() {
    const codeTexts = getCodeTexts();
    await loadFixture();
    // const codeTextsById = JSON.parse(await executeExpression(`JSON.stringify(Object.fromEntries(${JSON.stringify(Object.keys(CODE_TEXTS))}.map((id) => {
    const codeTextsById: Record<string, string | string[]> = JSON.parse(await executeExpression(`JSON.stringify(Object.fromEntries(${JSON.stringify(Object.keys(codeTexts))}.map((id) => {
        const node = document.querySelector('#diagram [id*="flowchart-' + id + '-"]');
        if (!node)
            return [id, 'node missing; node ids: ' + [...document.querySelectorAll('#diagram [id^="flowchart-"]')].map((found) => found.id).join(',') + '; error log: ' + errorLog.textContent.slice(0, 300)];
        return [id, [...node.querySelectorAll('code')].map((code) => code.textContent)];
    })))`));
    for (const [id, codeText] of Object.entries(codeTexts))
        assert.deepEqual(codeTextsById[id], [codeText], `main diagram node ${id}`);
}

async function assertPhoneBlockCodeSpans() {
    const codeTexts = getCodeTexts();
    await loadFixture();
    for (const [id, codeText] of Object.entries(codeTexts)) {
        await dispatchMouseClickOnNode(id);
        // await waitMilliseconds(300);
        // const codeTexts = JSON.parse(await executeExpression(`JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id="${id}"] code')].map((code) => code.textContent))`));
        const codeTextsInBlock: string[] = JSON.parse(await executeExpression(`JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id="${id}"] code')].map((code) => code.textContent))`));
        assert.deepEqual(codeTextsInBlock, [codeText], `phone block ${id}`);
    }
}

function registerBacktickCodeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_main_diagram_code_spans_show_angle_brackets_and_ampersands_exactly", assertMainDiagramCodeSpans);
    test("test_phone_block_code_spans_show_angle_brackets_and_ampersands_exactly", assertPhoneBlockCodeSpans);
}

describe("backtick code special characters", registerBacktickCodeTests);
