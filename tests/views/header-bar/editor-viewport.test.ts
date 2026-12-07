import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { getScrollFixtureName, loadScrollFixtureSource } from "../../fixtures.ts";
import { dispatchNodeClick, openEditorDrawer, getOutputScrollTop } from "../../editor-helpers.ts";
import { readInspectorFocus, getInspectorPlacement } from "../../inspectorHelpers.ts";
import type { EditorMetadata } from "../../../source/model/editor-types.ts";

async function resetScrollFixtureFile() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getScrollFixtureName()}`, { method: "PUT", body: loadScrollFixtureSource() });
}

async function assertDiagramOverflowsOutput() {
    // Step: the accountability diagram overflows #output, so scrolling is real.
    // const overflow = await executeExpression("JSON.stringify({sh: document.getElementById('output').scrollHeight, ch: document.getElementById('output').clientHeight})").then(JSON.parse);
    const overflow: { sh: number; ch: number } = await executeExpression<string>("JSON.stringify({sh: document.getElementById('output').scrollHeight, ch: document.getElementById('output').clientHeight})").then(JSON.parse);
    assert.ok(overflow.sh > overflow.ch);
}

async function assertSelectingNodeKeepsScrollPosition() {
    // Step: selecting a node keeps the scroll position, and the card remains drawer-anchored.
    await dispatchNodeClick("B_RAISE_ISSUE");
    assert.equal(await getOutputScrollTop(), 150);
    assert.equal((await getInspectorPlacement()).atDrawerEdge, true);
}

async function assertCommittingWithEnterKeepsScrollPosition() {
    // Step: committing the text with Enter rerenders, saves, and keeps the scroll position.
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.value = 'Other side raises an issue'; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); })()");
    await executeExpression("window.editorActionPromise");
    await waitForRender();
    assert.equal(await getOutputScrollTop(), 150);
}

async function assertDismissingKeepsScrollPosition() {
    // Step: dismissing keeps the scroll position.
    await dispatchNodeClick("B_RAISE_ISSUE");
    await executeExpression("document.getElementById('nodeInspectorDismissBtn').click()");
    assert.equal(await getOutputScrollTop(), 150);
}

async function assertInspectorKeepsDiagramScrollPosition() {
    // Scenario: selecting, committing with Enter, and dismissing never move #output's scroll position.
    // await executeExpression(`phoneToggle.checked = false; phoneToggle.dispatchEvent(new Event('change'));`);
    await executeExpression(`loadDiagram(${JSON.stringify(getScrollFixtureName())})`);
    // await waitMilliseconds(500);
    await assertDiagramOverflowsOutput();
    await executeExpression("document.getElementById('output').scrollTop = 150");
    await assertSelectingNodeKeepsScrollPosition();
    await assertCommittingWithEnterKeepsScrollPosition();
    await assertDismissingKeepsScrollPosition();
    // Step: put the accountability file back to its original bytes.
    await resetScrollFixtureFile();
}

async function saveEditorChangeOnScrollFixture() {
    await resetScrollFixtureFile();
    // await executeExpression(`phoneToggle.checked = false; phoneToggle.dispatchEvent(new Event('change'));`);
    await executeExpression(`loadDiagram(${JSON.stringify(getScrollFixtureName())})`);
    // await waitMilliseconds(500);
    await executeExpression("document.getElementById('output').scrollLeft = 0; document.getElementById('output').scrollTop = 150; window.selectEditorNode('B_RAISE_ISSUE'); window.addBlockAfter(); window.editorActionPromise");
}

async function readSavedScrollFixture(): Promise<string> {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getScrollFixtureName()}`);
    return response.text();
}

function assertMetadataHoldsSelectionAndViewport(savedMetadata: EditorMetadata) {
    assert.deepEqual({
        lastSelectedNodeId: savedMetadata.lastSelectedNodeId,
        outputScrollLeft: savedMetadata.outputScrollLeft,
        outputScrollTop: savedMetadata.outputScrollTop,
    }, {
        lastSelectedNodeId: 'B_RAISE_ISSUE', outputScrollLeft: 0, outputScrollTop: 150,
    });
}

function assertSavedTrailerHoldsSelectionAndViewport(saved: string) {
    const trailer = saved.match(/%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% (\{[^\n]+\})\n%%%%====$/);
    assert.ok(trailer);
    // const savedMetadata = JSON.parse(trailer[1]);
    const savedMetadata = JSON.parse(trailer[1]) as EditorMetadata;
    assertMetadataHoldsSelectionAndViewport(savedMetadata);
    assert.equal(savedMetadata.typeColors, undefined);
    assert.equal(savedMetadata.nodeTypes, undefined);
    assert.equal([...saved.matchAll(/%%%%====/g)].length, 2);
}

async function assertLoadRestoresSelectedNodeAndViewport() {
    // Step: a load restores the selected node and saved viewport, while Mermaid still renders the comment trailer.
    await executeExpression(`document.getElementById('output').scrollTop = 0; loadDiagram(${JSON.stringify(getScrollFixtureName())})`);
    // await waitMilliseconds(500);
    assert.deepEqual(await readInspectorFocus(), { activeId: '', selectedId: 'B_RAISE_ISSUE' });
    assert.equal(await getOutputScrollTop(), 150);
    await resetScrollFixtureFile();
}

async function assertSaveWritesAndLoadRestoresEditorMetadataTrailer() {
    // Scenario: saving an editor change records the current selection and output viewport in a Mermaid comment trailer.
    await saveEditorChangeOnScrollFixture();

    const saved = await readSavedScrollFixture();
    assertSavedTrailerHoldsSelectionAndViewport(saved);

    await assertLoadRestoresSelectedNodeAndViewport();
}

function registerEditorViewportTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);

    test("test_inspector_keeps_the_diagram_scroll_position", assertInspectorKeepsDiagramScrollPosition);

    test("test_save_persists_and_load_restores_editor_metadata_trailer", assertSaveWritesAndLoadRestoresEditorMetadataTrailer);
}

describe("editor viewport", registerEditorViewportTests);
