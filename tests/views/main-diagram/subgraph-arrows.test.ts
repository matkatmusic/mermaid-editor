import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeAndWaitForScrollEnd, executeExpression, waitForEditorAction, waitForTwoFrames } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer } from "../../editor-helpers.ts";

const ARROW_DIAGRAM_NAME = "subgraph-arrows.mmd";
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
const ARROW_DIAGRAM = `flowchart TD
  B_Start["Start"]
  subgraph SG_group [The group]
    B_One["One"]
    B_Two["Two"]
  end
  B_End["End"]
  B_Start --> SG_group
  B_One --> B_Two
  SG_group --> B_End`;

async function loadArrowDiagram() {
    await openEditorDrawer();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${ARROW_DIAGRAM_NAME}`, { method: "PUT", body: ARROW_DIAGRAM });
    await executeExpression("window.pageErrors = []; addEventListener('error', (event) => pageErrors.push(event.message)); addEventListener('unhandledrejection', (event) => pageErrors.push(String(event.reason)))");
    await executeAndWaitForRender(() => executeExpression(`loadDiagram('${ARROW_DIAGRAM_NAME}')`));
}

registerBrowserHooks(import.meta.url, loadArrowDiagram);

test("test_a_diagram_with_arrows_to_and_from_a_subgraph_shows_no_error", async () => {
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.equal(await executeExpression("document.querySelectorAll('#diagram path.flowchart-link').length"), 3);
});

test("test_a_click_on_a_block_in_the_subgraph_opens_the_inspector", async () => {
    await dispatchNodeClick("B_Two");
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "Two");
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

test("test_a_text_edit_saves_and_keeps_the_subgraph_lines_and_the_arrow_lines", async () => {
    await dispatchNodeClick("B_Two");
    await executeExpression("document.getElementById('nodeTextInput').value = 'Second'; document.getElementById('nodeTextInput').dispatchEvent(new Event('change', { bubbles: true }))");
    await waitForEditorAction();
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${ARROW_DIAGRAM_NAME}`)).text();
    assert.ok(saved.startsWith(ARROW_DIAGRAM.replace('B_Two["Two"]', 'B_Two["Second"]')), saved);
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

// The arrow head that the editor adds for an off screen end point carries the id of its arrow.
function clickAddedArrowHead(edgeId: string, isCommandClick: boolean) {
    return executeAndWaitForScrollEnd("#output", () => executeExpression(`(() => {
        const head = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        head.setAttribute('class', 'offscreen-arrow-head');
        head.setAttribute('data-edge-id', '${edgeId}');
        const arrow = document.querySelector('#diagram path.flowchart-link[data-id="${edgeId}"]');
        arrow.after(head);
        head.dispatchEvent(new MouseEvent('click', { bubbles: true, metaKey: ${isCommandClick} }));
    })()`));
}

// The distance in px from the middle of the output box to the middle of the subgraph box, up and down.
function measureSubgraphDistanceFromMiddle() {
    return executeExpression<number>(`(() => {
        const output = document.getElementById('output').getBoundingClientRect();
        const box = document.querySelector('#diagram g.cluster').getBoundingClientRect();
        return Math.abs((box.top + box.bottom) / 2 - (output.top + output.bottom) / 2);
    })()`);
}

for (const { name, edgeId, isCommandClick } of [
    // { name: "a_click_on_the_arrow_head_of_an_arrow_to_a_subgraph", edgeId: "L_B_Start_group_0", isCommandClick: false },
    // { name: "a_command_click_on_the_arrow_head_of_an_arrow_from_a_subgraph", edgeId: "L_group_B_End_0", isCommandClick: true },
    { name: "a_click_on_the_arrow_head_of_an_arrow_to_a_subgraph", edgeId: "L_B_Start_SG_group_0", isCommandClick: false },
    { name: "a_command_click_on_the_arrow_head_of_an_arrow_from_a_subgraph", edgeId: "L_SG_group_B_End_0", isCommandClick: true },
]) {
    test(`test_${name}_shows_the_subgraph_in_the_middle`, async () => {
        // Zoom in far, so the diagram is taller than the output box and a scroll is possible.
        await executeExpression("for (let i = 0; i < 8; i++) document.getElementById('zoomInBtn').click()");
        await executeExpression("document.getElementById('output').scrollTop = 0");
        await waitForTwoFrames();
        await clickAddedArrowHead(edgeId, isCommandClick);
        const distance = await measureSubgraphDistanceFromMiddle();
        assert.ok(distance <= 20, `the subgraph is ${distance}px from the middle`);
        assert.deepEqual(await executeExpression("pageErrors"), []);
    });
}
