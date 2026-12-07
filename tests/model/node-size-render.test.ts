/* eslint-disable check-file/filename-naming-convention -- a rename would edit files outside this job */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression } from "../cdp.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { getBody, loadSource, getMinimumNodeHeight, getMinimumNodeWidth,readNodeBox, readSourceLines } from "./nodeSizeHelpers.ts";

async function assertASizedBlockRendersAtTheStoredSize() {
    // Scenario: a size line of 400 by 120 makes the node box 400 by 120 px.
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_START","width":400,"height":120}`);
    const box = await readNodeBox("B_START");
    assert.ok(Math.abs(box.width - 400) < 1, JSON.stringify(box));
    assert.ok(Math.abs(box.height - 120) < 1, JSON.stringify(box));
}

async function assertASizedChoiceRendersAtTheStoredSize() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"Q_CHOICE_A_Y","width":300,"height":100}`);
    const box = await readNodeBox("Q_CHOICE_A_Y");
    assert.ok(Math.abs(box.width - 300) < 1, JSON.stringify(box));
    assert.ok(Math.abs(box.height - 100) < 1, JSON.stringify(box));
}

async function readHexagonBoxAndError(): Promise<{ width: number; height: number; error: string }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const box = document.querySelector('#diagram g.node[id*="flowchart-Q_A-"] polygon').getBBox();
        return { width: box.width, height: box.height, error: document.getElementById('error').textContent };
    })())`));
}

async function assertASizedHexagonDecisionRendersWithTheLabelSizeOfTheStoredSize() {
    // Scenario: a hexagon gets the label size of a block; its box is wider because of side points.
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"Q_A","width":400,"height":120}`);
    const box = await readHexagonBoxAndError();
    assert.equal(box.error, "");
    assert.ok(box.width >= 400 - 1, JSON.stringify(box));
    assert.ok(box.height >= 120 - 1, JSON.stringify(box));
}

async function assertASizeSmallerThanTheMinimumRendersAt25ZeroCharactersAnd2Rows() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_START","width":50,"height":20}`);
    const box = await readNodeBox("B_START");
    assert.ok(Math.abs(box.width - getMinimumNodeWidth()) < 1.5, JSON.stringify(box));
    assert.ok(Math.abs(box.height - getMinimumNodeHeight()) < 1.5, JSON.stringify(box));
}

async function assertABlockGrowsTallerWhenItsTextDoesNotFitTheStoredHeight() {
    // Scenario: the stored height stays 30; the node grows and the text stays visible.
    const longText = "word ".repeat(40).trim();
    await loadSource(`${getBody().replace('B_START["Start"]', `B_START["${longText}"]`)}\n%% ==props==: {"blockId":"B_START","width":300,"height":30}`);
    const box = await readNodeBox("B_START");
    assert.ok(Math.abs(box.width - 300) < 1, JSON.stringify(box));
    assert.ok(box.height > getMinimumNodeHeight() + 24, JSON.stringify(box));
    assert.ok((await readSourceLines()).includes('%% ==props==: {"blockId":"B_START","width":300,"height":30}'));
}

async function installMermaidRenderCapture() {
    await executeExpression(`(() => {
        window.capturedSources = [];
        window.originalMermaidRender = mermaid.render;
        mermaid.render = (...args) => { window.capturedSources.push(args[1]); return window.originalMermaidRender.apply(mermaid, args); };
    })()`);
}

async function readFirstCapturedMermaidSource(): Promise<string> {
    // Mermaid gets a text only when the text differs from the text of the drawing on screen.
    await executeExpression("codeBox.value += '\\n%% draw again'; window.render()");
    const captured: string = await executeExpression("window.capturedSources[0]");
    await executeExpression("mermaid.render = window.originalMermaidRender");
    return captured;
}

async function assertANodeWithoutASizeLineGivesMermaidTheSameLineAsBefore() {
    // Scenario: only B_START has a size line; B_END reaches Mermaid with only the usual margin wrapper.
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_START","width":400,"height":120}`);
    await installMermaidRenderCapture();
    const captured = await readFirstCapturedMermaidSource();
    const lines = captured.split("\n");
    assert.ok(lines.includes('  B_END["<div style=\'margin:-8px -12px\'>End</div>"]'), captured);
    let startLineHasWrapper = false;
    for (const line of lines) {
        const isStartWrapperLine = line.startsWith('  B_START["<div style=');
        if (isStartWrapperLine)
            startLineHasWrapper = true;
    }
    assert.ok(startLineHasWrapper, captured);
}

function registerNodeSizeRenderTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_sized_block_renders_at_the_stored_size", assertASizedBlockRendersAtTheStoredSize);
    test("test_a_sized_choice_renders_at_the_stored_size", assertASizedChoiceRendersAtTheStoredSize);
    test("test_a_sized_hexagon_decision_renders_with_the_label_size_of_the_stored_size", assertASizedHexagonDecisionRendersWithTheLabelSizeOfTheStoredSize);
    test("test_a_size_smaller_than_the_minimum_renders_at_25_zero_characters_and_2_rows", assertASizeSmallerThanTheMinimumRendersAt25ZeroCharactersAnd2Rows);
    test("test_a_block_grows_taller_when_its_text_does_not_fit_the_stored_height", assertABlockGrowsTallerWhenItsTextDoesNotFitTheStoredHeight);
    test("test_a_node_without_a_size_line_gives_mermaid_the_same_line_as_before", assertANodeWithoutASizeLineGivesMermaidTheSameLineAsBefore);
}

describe("node size render", registerNodeSizeRenderTests);
