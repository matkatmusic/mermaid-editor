import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME, SCROLL_FIXTURE_NAME, editorFixtureSource, scrollFixtureSource } from "../../fixtures.ts";
import { dispatchNodeClick, openEditorDrawer, getOutputScrollTop, setEditorSource } from "../../editor-helpers.ts";
import { readInspectorFocus, getInspectorPlacement } from "../../inspector-helpers.ts";
import type { EditorMetadata } from "../../../source/model/editor-types.ts";

async function resetScrollFixtureFile() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${SCROLL_FIXTURE_NAME}`, { method: "PUT", body: scrollFixtureSource });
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
    await executeExpression(`loadDiagram(${JSON.stringify(SCROLL_FIXTURE_NAME)})`);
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
    await executeExpression(`loadDiagram(${JSON.stringify(SCROLL_FIXTURE_NAME)})`);
    // await waitMilliseconds(500);
    await executeExpression("document.getElementById('output').scrollLeft = 0; document.getElementById('output').scrollTop = 150; window.selectEditorNode('B_RAISE_ISSUE'); window.addBlockAfter(); window.editorActionPromise");
}

async function readSavedScrollFixture(): Promise<string> {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${SCROLL_FIXTURE_NAME}`);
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
    await executeExpression(`document.getElementById('output').scrollTop = 0; loadDiagram(${JSON.stringify(SCROLL_FIXTURE_NAME)})`);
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

function buildWideNodeLines(): string[] {
    const lines: string[] = [];
    for (let number = 1; number <= 10; number++) {
        lines.push(`  B_WIDE_${number}["Wide ${number}"]`);
    }
    return lines;
}

function buildDeepNodeLines(): string[] {
    const lines: string[] = [];
    for (let number = 1; number <= 12; number++) {
        lines.push(`  B_DEEP_${number}["Deep ${number}"]`);
    }
    return lines;
}

function buildWideEdgeLines(): string[] {
    const lines = ['  B_FIRST --> Q_PICK'];
    for (let number = 1; number <= 10; number++) {
        lines.push(`  Q_PICK --> B_WIDE_${number}`);
    }
    return lines;
}

function buildDeepEdgeLines(): string[] {
    const lines: string[] = [];
    for (let number = 1; number <= 11; number++) {
        lines.push(`  B_DEEP_${number} --> B_DEEP_${number + 1}`);
    }
    return lines;
}

function buildWideAndDeepDiagramBody(): string {
    return [
        'flowchart TD',
        '  B_FIRST["First"]',
        '  Q_PICK{"Pick"}',
        ...buildWideNodeLines(),
        ...buildDeepNodeLines(),
        ...buildWideEdgeLines(),
        '  B_WIDE_1 --> B_DEEP_1',
        ...buildDeepEdgeLines(),
    ].join('\n');
}

async function writeEditorFixtureFile(source: string) {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: source });
}

async function setOutputScrollToEndAndReadViewport(): Promise<{ left: number; top: number }> {
    // const oldViewport = await executeExpression(`JSON.stringify((() => {
    const oldViewport: { left: number; top: number } = await executeExpression<string>(`JSON.stringify((() => {
    const output = document.getElementById('output');
    output.scrollLeft = output.scrollWidth;
    output.scrollTop = output.scrollHeight;
    return { left: output.scrollLeft, top: output.scrollTop };
  })())`).then(JSON.parse);
    return oldViewport;
}

async function readRestoredViewport(): Promise<{ left: number; top: number; firstVisible: boolean }> {
    // const restored = await executeExpression(`JSON.stringify((() => {
    const restored: { left: number; top: number; firstVisible: boolean } = await executeExpression<string>(`JSON.stringify((() => {
    const output = document.getElementById('output');
    const pane = output.getBoundingClientRect();
    const first = document.querySelector('#diagram [id*="flowchart-B_FIRST-"]').getBoundingClientRect();
    return {
      left: output.scrollLeft,
      top: output.scrollTop,
      firstVisible: first.left >= pane.left && first.right <= pane.right && first.top >= pane.top && first.bottom <= pane.bottom,
    };
  })())`).then(JSON.parse);
    return restored;
}

function assertViewportIsScrolledAwayFromStart(viewport: { left: number; top: number }) {
    assert.ok(viewport.left > 0);
    assert.ok(viewport.top > 0);
}

function assertRestoredViewportIsEarlierThanOldViewport(restored: { left: number; top: number }, oldViewport: { left: number; top: number }) {
    assert.ok(restored.left < oldViewport.left);
    assert.ok(restored.top < oldViewport.top);
}

async function assertLoadUsesFirstNodePositionWhenScrollMetadataIsMissing() {
    // The disk write below meets unsaved editor text, so the clash question must not block headless Chrome.
    await executeExpression("window.confirm = () => true");
    const body = buildWideAndDeepDiagramBody();
    const sourceWithoutScroll = `${body}\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% {"lastSelectedNodeId":null}\n%%%%====`;
    await writeEditorFixtureFile(sourceWithoutScroll);
    await setEditorSource(body);
    const oldViewport = await setOutputScrollToEndAndReadViewport();
    assertViewportIsScrolledAwayFromStart(oldViewport);

    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    const restored = await readRestoredViewport();
    assert.equal(restored.firstVisible, true, JSON.stringify({ oldViewport, restored }));
    assertRestoredViewportIsEarlierThanOldViewport(restored, oldViewport);

    // Disabled by task 157: with no saved selected block, a saved scroll position is not applied; the starting block is shown.
    // open-start-block.test.ts proves the new behavior.
    // const sourceWithZeroScroll = `${body}\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% {"lastSelectedNodeId":null,"outputScrollLeft":0,"outputScrollTop":0}\n%%%%====`;
    // await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: sourceWithZeroScroll });
    // await executeExpression(`(() => { const output = document.getElementById('output'); output.scrollLeft = output.scrollWidth; output.scrollTop = output.scrollHeight; })()`);
    // await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    // // assert.deepEqual(await executeExpression(`JSON.stringify({ left: document.getElementById('output').scrollLeft, top: document.getElementById('output').scrollTop })`).then(JSON.parse), { left: 0, top: 0 });
    // assert.deepEqual(await executeExpression<string>(`JSON.stringify({ left: document.getElementById('output').scrollLeft, top: document.getElementById('output').scrollTop })`).then(JSON.parse) as { left: number; top: number }, { left: 0, top: 0 });
    await writeEditorFixtureFile(editorFixtureSource);
}

function registerEditorViewportTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);

    test("test_inspector_keeps_the_diagram_scroll_position", assertInspectorKeepsDiagramScrollPosition);

    test("test_save_persists_and_load_restores_editor_metadata_trailer", assertSaveWritesAndLoadRestoresEditorMetadataTrailer);

    test("test_load_uses_the_first_node_position_when_scroll_metadata_is_missing", assertLoadUsesFirstNodePositionWhenScrollMetadataIsMissing);
}

describe("editor viewport", registerEditorViewportTests);
