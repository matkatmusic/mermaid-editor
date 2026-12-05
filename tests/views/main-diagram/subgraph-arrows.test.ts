import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeAndWaitForScrollEnd, executeExpression, waitForEditorAction, waitForTwoFrames } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer } from "../../editor-helpers.ts";

function getArrowDiagramName() {
    return "subgraph-arrows.mmd";
}
// const ARROW_DIAGRAM = `flowchart TD
//   B_Start["Start"]
//   subgraph group [The group]
//     B_One["One"]
//     B_Two["Two"]
//   end
//   B_End["End"]
//   B_Start --> group
//   B_One --> B_Two
//   group --> B_End`;
function getArrowDiagram() {
    return `flowchart TD
  B_Start["Start"]
  subgraph SG_group [The group]
    B_One["One"]
    B_Two["Two"]
  end
  B_End["End"]
  B_Start --> SG_group
  B_One --> B_Two
  SG_group --> B_End`;
}

function loadArrowDiagramInBrowser() {
    return executeExpression(`loadDiagram('${getArrowDiagramName()}')`);
}

async function loadArrowDiagram() {
    await openEditorDrawer();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getArrowDiagramName()}`, { method: "PUT", body: getArrowDiagram() });
    await executeExpression("window.pageErrors = []; addEventListener('error', (event) => pageErrors.push(event.message)); addEventListener('unhandledrejection', (event) => pageErrors.push(String(event.reason)))");
    await executeAndWaitForRender(loadArrowDiagramInBrowser);
}

async function assertDiagramWithArrowsToAndFromSubgraphShowsNoError() {
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.equal(await executeExpression("document.querySelectorAll('#diagram path.flowchart-link').length"), 3);
}

async function assertClickOnBlockInSubgraphOpensInspector() {
    await dispatchNodeClick("B_Two");
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "Two");
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

async function assertTextEditKeepsSubgraphLinesAndArrowLines() {
    await dispatchNodeClick("B_Two");
    await executeExpression("document.getElementById('nodeTextInput').value = 'Second'; document.getElementById('nodeTextInput').dispatchEvent(new Event('change', { bubbles: true }))");
    await waitForEditorAction();
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getArrowDiagramName()}`)).text();
    assert.ok(saved.startsWith(getArrowDiagram().replace('B_Two["Two"]', 'B_Two["Second"]')), saved);
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

// The arrow head that the editor adds for an off screen end point carries the id of its arrow.
function dispatchClickOnAddedArrowHead(edgeId: string, isCommandClick: boolean) {
    function dispatchAddedArrowHeadClick() {
        return executeExpression(`(() => {
        const head = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        head.setAttribute('class', 'offscreen-arrow-head');
        head.setAttribute('data-edge-id', '${edgeId}');
        const arrow = document.querySelector('#diagram path.flowchart-link[data-id="${edgeId}"]');
        arrow.after(head);
        head.dispatchEvent(new MouseEvent('click', { bubbles: true, metaKey: ${isCommandClick} }));
    })()`);
    }
    return executeAndWaitForScrollEnd("#output", dispatchAddedArrowHeadClick);
}

// Distance in px from the middle of the output box to the middle of the subgraph.
function measureSubgraphDistanceFromMiddle() {
    return executeExpression<number>(`(() => {
        const output = document.getElementById('output').getBoundingClientRect();
        const box = document.querySelector('#diagram g.cluster').getBoundingClientRect();
        return Math.abs((box.top + box.bottom) / 2 - (output.top + output.bottom) / 2);
    })()`);
}

function createArrowHeadClickTestBody(edgeId: string, isCommandClick: boolean) {
    async function assertArrowHeadClickShowsSubgraphInMiddle() {
        // Zoom in far, so the diagram is taller than the output box and a scroll is possible.
        await executeExpression("for (let i = 0; i < 8; i++) document.getElementById('zoomInBtn').click()");
        await executeExpression("document.getElementById('output').scrollTop = 0");
        await waitForTwoFrames();
        await dispatchClickOnAddedArrowHead(edgeId, isCommandClick);
        const distance = await measureSubgraphDistanceFromMiddle();
        assert.ok(distance <= 20, `the subgraph is ${distance}px from the middle`);
        assert.deepEqual(await executeExpression("pageErrors"), []);
    }
    return assertArrowHeadClickShowsSubgraphInMiddle;
}

function main() {
    registerBrowserHooks(import.meta.url, loadArrowDiagram);
    test("test_a_diagram_with_arrows_to_and_from_a_subgraph_shows_no_error", assertDiagramWithArrowsToAndFromSubgraphShowsNoError);
    test("test_a_click_on_a_block_in_the_subgraph_opens_the_inspector", assertClickOnBlockInSubgraphOpensInspector);
    test("test_a_text_edit_saves_and_keeps_the_subgraph_lines_and_the_arrow_lines", assertTextEditKeepsSubgraphLinesAndArrowLines);
    for (const { name, edgeId, isCommandClick } of [
        // { name: "a_click_on_the_arrow_head_of_an_arrow_to_a_subgraph", edgeId: "L_B_Start_group_0", isCommandClick: false }, { name: "a_command_click_on_the_arrow_head_of_an_arrow_from_a_subgraph", edgeId: "L_group_B_End_0", isCommandClick: true },
        { name: "a_click_on_the_arrow_head_of_an_arrow_to_a_subgraph", edgeId: "L_B_Start_SG_group_0", isCommandClick: false },
        { name: "a_command_click_on_the_arrow_head_of_an_arrow_from_a_subgraph", edgeId: "L_SG_group_B_End_0", isCommandClick: true },
    ]) {
        test(`test_${name}_shows_the_subgraph_in_the_middle`, createArrowHeadClickTestBody(edgeId, isCommandClick));
    }
}

if (import.meta.main) {
    main();
}
