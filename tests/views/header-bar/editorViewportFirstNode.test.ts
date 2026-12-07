import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName, loadEditorFixtureSource } from "../../fixtures.ts";
import { openEditorDrawer, setEditorSource } from "../../editor-helpers.ts";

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
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: 'PUT', body: source });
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

    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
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
    await writeEditorFixtureFile(loadEditorFixtureSource());
}

function registerEditorViewportFirstNodeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);

    test("test_load_uses_the_first_node_position_when_scroll_metadata_is_missing", assertLoadUsesFirstNodePositionWhenScrollMetadataIsMissing);
}

describe("editor viewport first node", registerEditorViewportFirstNodeTests);
