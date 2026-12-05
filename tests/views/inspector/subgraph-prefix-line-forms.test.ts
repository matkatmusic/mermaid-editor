import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForEditorAction, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { buildLineFormDiagram, saveDiagramByClickingSaveButton, selectSubgraphWithMouse, countSelectedSubgraphs, getSavedDiagram, listDrawnNodeIds, loadDiagramText } from "./subgraph-prefix-helpers.ts";

function listLineForms() {
    return [
        ["subgraph my-group", "subgraph SG_my-group [my-group]", "  B_Start --> my-group", "  B_Start --> SG_my-group"],
        ["subgraph my-group [T]", "subgraph SG_my-group [T]", "  B_Start --> my-group", "  B_Start --> SG_my-group"],
        ["subgraph My Title", "subgraph My Title", "  B_Start --> B_One", "  B_Start --> B_One"],
        ['subgraph "Title"', 'subgraph "Title"', "  B_Start --> B_One", "  B_Start --> B_One"],
    ];
}

function executeRenderCall() {
    return executeExpression("render()");
}

async function assertSaveWritesTheLine(oldLine: string, savedLine: string, oldArrow: string, savedArrow: string) {
    await loadDiagramText(buildLineFormDiagram(oldLine, oldArrow));
    await saveDiagramByClickingSaveButton();
    assert.equal(await getSavedDiagram(), buildLineFormDiagram(savedLine, savedArrow));
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

async function assertDiagramDrawsTheSameBlocksAfterSave(oldLine: string, oldArrow: string) {
    await loadDiagramText(buildLineFormDiagram(oldLine, oldArrow));
    assert.equal(await listDrawnNodeIds(), "B_One,B_Start");
    await executeAndWaitForRender(executeRenderCall);
    await saveDiagramByClickingSaveButton();
    await waitForTwoFrames();
    assert.equal(await listDrawnNodeIds(), "B_One,B_Start");
    assert.equal(await executeExpression("document.querySelectorAll('#diagram g.cluster').length"), 1);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

function registerTestsOfLineForm(oldLine: string, savedLine: string, oldArrow: string, savedArrow: string) {
    test(`test_a_save_writes_the_line_${oldLine}`, assertSaveWritesTheLine.bind(null, oldLine, savedLine, oldArrow, savedArrow));
    test(`test_the_diagram_draws_the_same_blocks_after_a_save_of_the_line_${oldLine}`, assertDiagramDrawsTheSameBlocksAfterSave.bind(null, oldLine, oldArrow));
}

async function assertClickSelectsTheBoxOfAHyphenSubgraphId() {
    await loadDiagramText(buildLineFormDiagram("subgraph my-group [T]", "  B_Start --> my-group"));
    await saveDiagramByClickingSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_my-group"]')`);
    await selectSubgraphWithMouse("SG_my-group");
    assert.equal(await countSelectedSubgraphs("SG_my-group"), 1);
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

async function assertClickOnABlockLeavesTheBoxOfAHyphenSubgraphId() {
    await loadDiagramText(buildLineFormDiagram("subgraph SG_my-group [T]", "  B_Start --> B_One"));
    await selectSubgraphWithMouse("SG_my-group");
    await executeExpression("document.querySelector('#diagram g.node[id*=\"flowchart-B_Start-\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForEditorAction();
    assert.equal(await countSelectedSubgraphs("SG_my-group"), 0);
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "Start");
}

function main() {
    registerBrowserHooks(import.meta.url);
    for (const [oldLine, savedLine, oldArrow, savedArrow] of listLineForms()) {
        registerTestsOfLineForm(oldLine, savedLine, oldArrow, savedArrow);
    }
    test("test_a_click_selects_the_box_of_a_subgraph_id_with_a_hyphen", assertClickSelectsTheBoxOfAHyphenSubgraphId);
    test("test_a_click_on_a_block_leaves_the_box_of_a_subgraph_id_with_a_hyphen", assertClickOnABlockLeavesTheBoxOfAHyphenSubgraphId);
}

if (import.meta.main) {
    main();
}
