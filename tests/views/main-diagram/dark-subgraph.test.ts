import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";

const SUBGRAPH_DIAGRAM_NAME = "dark-subgraph.mmd";
const SUBGRAPH_DIAGRAM = `flowchart TD
  B_Start["Start"]
  subgraph group
    B_One["One"]
    B_Two["Two"]
  end
  B_Start --> B_One`;

async function loadSubgraphDiagram() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${SUBGRAPH_DIAGRAM_NAME}`, { method: "PUT", body: SUBGRAPH_DIAGRAM });
    await executeAndWaitForRender(() => executeExpression(`loadDiagram('${SUBGRAPH_DIAGRAM_NAME}')`));
}

registerBrowserHooks(import.meta.url, loadSubgraphDiagram);

function getSubgraphColors() {
    return executeExpression(`(() => {
        const box = getComputedStyle(document.querySelector('#diagram g.cluster rect'));
        const title = getComputedStyle(document.querySelector('#diagram g.cluster .nodeLabel p'));
        return { boxFill: box.fill, boxStroke: box.stroke, titleColor: title.color };
    })()`);
}

function clickThemeButton() {
    return executeAndWaitForRender(() => executeExpression("document.getElementById('lightDarkModeBtn').click()"));
}

test("test_dark_mode_shows_a_dark_subgraph_box_with_a_readable_title", async () => {
    // The page starts in dark mode: the box, its border and its title use the page colors.
    assert.deepEqual(await getSubgraphColors(), { boxFill: "rgb(43, 43, 43)", boxStroke: "rgb(85, 85, 85)", titleColor: "rgb(230, 230, 230)" });
});

test("test_light_mode_keeps_the_mermaid_subgraph_colors", async () => {
    // Change to light mode: the box, its border and its title keep the Mermaid colors.
    await clickThemeButton();
    const colors = await getSubgraphColors();
    // All test files share this browser, so dark mode comes back and the stored choice must not stay.
    await clickThemeButton();
    await executeExpression("localStorage.removeItem('theme')");
    assert.deepEqual(colors, { boxFill: "rgb(255, 255, 222)", boxStroke: "rgb(147, 112, 219)", titleColor: "rgb(51, 51, 51)" });
});
