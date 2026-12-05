import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";

function getSubgraphDiagramName(): string {
    return "dark-subgraph.mmd";
}

function getSubgraphDiagram(): string {
    return `flowchart TD
  B_Start["Start"]
  subgraph group
    B_One["One"]
    B_Two["Two"]
  end
  B_Start --> B_One`;
}

function loadSubgraphDiagramInPage(): Promise<unknown> {
    return executeExpression(`loadDiagram('${getSubgraphDiagramName()}')`);
}

async function loadSubgraphDiagram() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getSubgraphDiagramName()}`, { method: "PUT", body: getSubgraphDiagram() });
    await executeAndWaitForRender(loadSubgraphDiagramInPage);
}

function getSubgraphColors() {
    return executeExpression(`(() => {
        const box = getComputedStyle(document.querySelector('#diagram g.cluster rect'));
        const title = getComputedStyle(document.querySelector('#diagram g.cluster .nodeLabel p'));
        return { boxFill: box.fill, boxStroke: box.stroke, titleColor: title.color };
    })()`);
}

function triggerThemeButtonClickInPage(): Promise<unknown> {
    return executeExpression("document.getElementById('lightDarkModeBtn').click()");
}

function toggleThemeByButton() {
    return executeAndWaitForRender(triggerThemeButtonClickInPage);
}

async function test_assertDarkModeShowsDarkSubgraphBoxWithReadableTitle(): Promise<void> {
    // The page starts in dark mode: the box, its border and its title use the page colors.
    assert.deepEqual(await getSubgraphColors(), { boxFill: "rgb(43, 43, 43)", boxStroke: "rgb(85, 85, 85)", titleColor: "rgb(230, 230, 230)" });
}

async function test_assertLightModeKeepsMermaidSubgraphColors(): Promise<void> {
    // Change to light mode: the box, its border and its title keep the Mermaid colors.
    await toggleThemeByButton();
    const colors = await getSubgraphColors();
    // All test files share this browser, so dark mode comes back and the stored choice must not stay.
    await toggleThemeByButton();
    await executeExpression("localStorage.removeItem('theme')");
    assert.deepEqual(colors, { boxFill: "rgb(255, 255, 222)", boxStroke: "rgb(147, 112, 219)", titleColor: "rgb(51, 51, 51)" });
}

function main(): void {
    registerBrowserHooks(import.meta.url, loadSubgraphDiagram);
    test("test_dark_mode_shows_a_dark_subgraph_box_with_a_readable_title", test_assertDarkModeShowsDarkSubgraphBoxWithReadableTitle);
    test("test_light_mode_keeps_the_mermaid_subgraph_colors", test_assertLightModeKeepsMermaidSubgraphColors);
}

if (import.meta.main) {
    main();
}
