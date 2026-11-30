import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// import { join } from "node:path";
import { basename, join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { computeExpectedDrawnText } from "../../../source/model/block-text.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const DIAGRAM_FOLDER = join(process.cwd(), "..", "diagrams");
// The diagrams that the editor accepts and that declare each id one time.
// const DIAGRAM_NAMES = ["accountability.mmd", "say-something-or-let-it-go.mmd"];
const DIAGRAM_PATHS = [
    join(DIAGRAM_FOLDER, "accountability.mmd"),
    join(DIAGRAM_FOLDER, "say-something-or-let-it-go.mmd"),
    join(process.cwd(), "tests", "puzzle-solver-rules-v2.fixture.mmd"),
];

interface DrawnBlock {
    id: string;
    text: string;
}

// async function loadRepoDiagram(name: string) {
async function loadRepoDiagram(path: string) {
    await resetEditorFixture();
    // await setEditorSource(readFileSync(join(DIAGRAM_FOLDER, name), "utf8"));
    await setEditorSource(readFileSync(path, "utf8"));
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    // The expected text of each block, from the label in the source.
    const labels = await executeExpression<[string, string][]>("[...getEditorGraph().nodes.values()].map((node) => [node.id, node.label])");
    return new Map(labels.map(([id, label]) => [id, computeExpectedDrawnText(label)]));
}

function listDifferences(drawnBlocks: DrawnBlock[], expectedTexts: Map<string, string>) {
    return drawnBlocks
        .filter((block) => block.text !== expectedTexts.get(block.id))
        .map((block) => `${block.id}: Node text ${JSON.stringify(expectedTexts.get(block.id))}, drawn ${JSON.stringify(block.text)}`);
}

async function readMainBlocks() {
    return await executeExpression<DrawnBlock[]>("[...document.querySelectorAll('#diagram g.node')].map((node) => ({ id: getNodeId(node), text: readMainDrawnText(node) }))");
}

// The phone view shows one route at a time: a click on each block that no earlier route showed makes it show.
async function readPhoneBlocks(ids: string[]) {
    const shownBlocks = new Map<string, string>();
    for (const id of ids) {
        if (shownBlocks.has(id))
            continue;
        const routeBlocks = await executeExpression<DrawnBlock[]>(`(async () => {
            document.querySelector('#diagram g.node[id*="flowchart-${id}-"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
            await editorActionPromise;
            await render();
            return [...document.querySelectorAll('#phoneDiagram [data-node-id]')].map((element) => ({ id: element.dataset.nodeId, text: readPhoneDrawnText(element) }));
        })()`);
        for (const block of routeBlocks)
            shownBlocks.set(block.id, block.text);
    }
    return [...shownBlocks].map(([id, text]) => ({ id, text }));
}

// for (const name of DIAGRAM_NAMES) {
for (const path of DIAGRAM_PATHS) {
    const name = basename(path);
    test(`test_the_main_diagram_draws_the_node_text_of_each_block_of_${name}`, async () => {
        // const expectedTexts = await loadRepoDiagram(name);
        const expectedTexts = await loadRepoDiagram(path);
        const drawnBlocks = await readMainBlocks();
        assert.deepEqual(drawnBlocks.map((block) => block.id).sort(), [...expectedTexts.keys()].sort());
        assert.deepEqual(listDifferences(drawnBlocks, expectedTexts), []);
    });
    test(`test_the_phone_view_draws_the_node_text_of_each_block_of_${name}`, async () => {
        // const expectedTexts = await loadRepoDiagram(name);
        const expectedTexts = await loadRepoDiagram(path);
        const drawnBlocks = await readPhoneBlocks([...expectedTexts.keys()]);
        assert.deepEqual(drawnBlocks.map((block) => block.id).sort(), [...expectedTexts.keys()].sort());
        assert.deepEqual(listDifferences(drawnBlocks, expectedTexts), []);
    });
}
