import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getLongName, selectYesAnswer, dispatchMouseClickOnElement, openNodeNamesDiagram, openSidePath } from "./phoneNodeNameHelpers.ts";

async function assertOpenNodeNamesDiagramShowsFirstBlockAndLongNameBlock() {
    // Open the node names diagram.
    await openNodeNamesDiagram();
    // The first shown block is B_A.
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-node-id]').dataset.nodeId"), "B_A");
    // The long named block is in the page.
    assert.equal(await executeExpression(`document.querySelector('#phoneDiagram [data-node-id="${getLongName()}"]') !== null`), true);
}

async function assertOpenSidePathShowsSidePath() {
    // Open the node names diagram, then open the side path of the long block.
    await openNodeNamesDiagram();
    await openSidePath();
    // The side path is in the page.
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null"), true);
}

async function assertAnswerYesShowsEndBlock() {
    // Open the node names diagram, then answer yes.
    await openNodeNamesDiagram();
    await selectYesAnswer();
    // The end block is in the page.
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_END\"]') !== null"), true);
}

async function assertClickWithMouseFiresClickOnElement() {
    // Open the node names diagram, and count the clicks on the first block.
    await openNodeNamesDiagram();
    await executeExpression("window.clickCount = 0; document.querySelector('#phoneDiagram [data-node-id=\"B_A\"]').addEventListener('click', () => { window.clickCount += 1; })");
    // Click the first block with the real mouse.
    await dispatchMouseClickOnElement("#phoneDiagram [data-node-id=\"B_A\"]");
    // The block got one click.
    assert.equal(await executeExpression("window.clickCount"), 1);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_open_node_names_diagram_shows_first_block_and_long_name_block", assertOpenNodeNamesDiagramShowsFirstBlockAndLongNameBlock);
    test("test_open_side_path_shows_side_path", assertOpenSidePathShowsSidePath);
    test("test_answer_yes_shows_end_block", assertAnswerYesShowsEndBlock);
    test("test_click_with_mouse_fires_click_on_element", assertClickWithMouseFiresClickOnElement);
}

if (import.meta.main) {
    main();
}
