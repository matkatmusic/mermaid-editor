import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// import { join } from "node:path";
import { basename, join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { computeExpectedDrawnText } from "../../../source/model/block-text.ts";

interface DrawnBlock {
    id: string;
    text: string;
}

// The diagrams that the editor accepts and that declare each id one time.
function getDiagramPaths(): string[] {
    const diagramFolder = join(process.cwd(), "..", "diagrams");
    return [
        join(diagramFolder, "accountability.mmd"),
        join(diagramFolder, "say-something-or-let-it-go.mmd"),
        join(process.cwd(), "tests", "puzzle-solver-rules-v2.fixture.mmd"),
    ];
}

function computeExpectedTexts(labels: [string, string][]): Map<string, string> {
    const expectedTexts = new Map<string, string>();
    for (const [id, label] of labels)
        expectedTexts.set(id, computeExpectedDrawnText(label));
    return expectedTexts;
}

async function loadRepoDiagram(path: string) {
    await resetEditorFixture();
    await setEditorSource(readFileSync(path, "utf8"));
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    // The expected text of each block, from the label in the source.
    const labels = await executeExpression<[string, string][]>("[...getEditorGraph().nodes.values()].map((node) => [node.id, node.label])");
    return computeExpectedTexts(labels);
}

function listDifferences(drawnBlocks: DrawnBlock[], expectedTexts: Map<string, string>) {
    const differences: string[] = [];
    for (const block of drawnBlocks) {
        const expectedText = expectedTexts.get(block.id);
        const isDifferent = block.text !== expectedText;
        if (isDifferent)
            differences.push(`${block.id}: Node text ${JSON.stringify(expectedText)}, drawn ${JSON.stringify(block.text)}`);
    }
    return differences;
}

function listSortedBlockIds(drawnBlocks: DrawnBlock[]): string[] {
    const ids: string[] = [];
    for (const block of drawnBlocks)
        ids.push(block.id);
    return ids.sort();
}

async function readMainBlocks() {
    return await executeExpression<DrawnBlock[]>("[...document.querySelectorAll('#diagram g.node')].map((node) => ({ id: getNodeId(node), text: readMainDrawnText(node) }))");
}

async function readPhoneBlocksAfterClickOnBlock(id: string) {
    return await executeExpression<DrawnBlock[]>(`(async () => {
        document.querySelector('#diagram g.node[id*="flowchart-${id}-"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await editorActionPromise;
        await render();
        return [...document.querySelectorAll('#phoneDiagram [data-node-id]')].map((element) => ({ id: element.dataset.nodeId, text: readPhoneDrawnText(element) }));
    })()`);
}

// The phone view shows one route at a time: a click shows each block that no earlier route showed.
async function readPhoneBlocks(ids: string[]) {
    const shownBlocks = new Map<string, string>();
    for (const id of ids) {
        const isAlreadyShown = shownBlocks.has(id);
        if (isAlreadyShown)
            continue;
        const routeBlocks = await readPhoneBlocksAfterClickOnBlock(id);
        for (const block of routeBlocks)
            shownBlocks.set(block.id, block.text);
    }
    const phoneBlocks: DrawnBlock[] = [];
    for (const [id, text] of shownBlocks)
        phoneBlocks.push({ id, text });
    return phoneBlocks;
}

async function assertMainDiagramDrawsNodeTextOfEachBlock(path: string): Promise<void> {
    const expectedTexts = await loadRepoDiagram(path);
    const drawnBlocks = await readMainBlocks();
    assert.deepEqual(listSortedBlockIds(drawnBlocks), [...expectedTexts.keys()].sort());
    assert.deepEqual(listDifferences(drawnBlocks, expectedTexts), []);
}

async function assertPhoneViewDrawsNodeTextOfEachBlock(path: string): Promise<void> {
    const expectedTexts = await loadRepoDiagram(path);
    const drawnBlocks = await readPhoneBlocks([...expectedTexts.keys()]);
    assert.deepEqual(listSortedBlockIds(drawnBlocks), [...expectedTexts.keys()].sort());
    assert.deepEqual(listDifferences(drawnBlocks, expectedTexts), []);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const path of getDiagramPaths()) {
        const name = basename(path);
        test(`test_the_main_diagram_draws_the_node_text_of_each_block_of_${name}`, assertMainDiagramDrawsNodeTextOfEachBlock.bind(null, path));
        test(`test_the_phone_view_draws_the_node_text_of_each_block_of_${name}`, assertPhoneViewDrawsNodeTextOfEachBlock.bind(null, path));
    }
}

if (import.meta.main) {
    main();
}
