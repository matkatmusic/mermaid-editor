import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { setEditorSource } from "../../editor-helpers.ts";
import { patchMermaidScript } from "../../../source/app/mermaid-script.ts";

const librarySource = readFileSync(join(process.cwd(), "node_modules/mermaid/dist/mermaid.min.js"), "utf8");
const smallDiagram = readFileSync(join(process.cwd(), "..", "diagrams", "say-something-or-let-it-go.mmd"), "utf8");

const DARK_COLORS = { primaryColor: "#ececff", nodeBkg: "#ececff", mainBkg: "#ececff", primaryTextColor: "#000", nodeTextColor: "#000", primaryBorderColor: "#9370db", nodeBorder: "#9370db" };
const THEMES = {
    dark: { theme: "dark", themeVariables: DARK_COLORS },
    light: { theme: "default", themeVariables: {} },
};

// Class lines, decisions, line breaks, code marks and arrow labels, as in the user's large diagrams.
function buildLargeDiagram(stepCount: number) {
    const lines = ["flowchart TD", "classDef done fill:#0a0,stroke:#050"];
    for (let step = 1; step <= stepCount; step++) {
        lines.push(`  B_${step}["Step ${step}:<br/>#96;for( file in files ) { ... }#96;"]`);
        lines.push(`  Q_${step}{"Is step ${step} done?"}`);
        lines.push(`  B_${step} --> Q_${step}`);
        lines.push(`  Q_${step} -- "yes" --> B_${step + 1}`);
        lines.push(`  Q_${step} -- "no" --> B_${step}`);
        lines.push(`  class B_${step} done`);
    }
    lines.push(`  B_${stepCount + 1}["End"]`);
    return lines.join("\n");
}

// Loads the library as the editor gets it from the server, and the library file as installed, next to each other.
async function loadBothLibraries() {
    const servedSource = await (await fetch(`http://localhost:${SERVER_PORT}/mermaid.min.js`)).text();
    await executeExpression(`(() => {
        const pageMermaid = globalThis.mermaid;
        function runAsScript(text) {
            const script = document.createElement("script");
            script.textContent = text;
            document.head.append(script);
            return globalThis.mermaid;
        }
        window.bothLibraries = { installed: runAsScript(${JSON.stringify(librarySource)}), served: runAsScript(${JSON.stringify(servedSource)}) };
        globalThis.mermaid = pageMermaid;
    })()`);
}

// The text that the editor really gives to Mermaid for this diagram.
async function readDrawingText(diagram: string) {
    await executeExpression(`(() => {
        const realRender = mermaid.render;
        window.drawingText = undefined;
        mermaid.render = (id, text) => { window.drawingText = text; mermaid.render = realRender; return realRender(id, text); };
    })()`);
    await setEditorSource(diagram);
    return executeExpression<string>("window.drawingText");
}

async function drawWith(library: "installed" | "served", drawingText: string, theme: keyof typeof THEMES) {
    const options = { startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000, maxEdges: 1500, flowchart: { wrappingWidth: 600, minNodeWidth: 0 }, ...THEMES[theme] };
    return executeExpression<string>(`(async () => {
        window.bothLibraries.${library}.initialize(${JSON.stringify(options)});
        return (await window.bothLibraries.${library}.render("keptSettingsCheck", ${JSON.stringify(drawingText)})).svg;
    })()`);
}

function readSettingsOf(library: "installed" | "served") {
    return executeExpression<string>(`JSON.stringify(window.bothLibraries.${library}.mermaidAPI.getConfig(), (key, value) => typeof value === "function" ? value.toString() : value)`);
}

async function assertSameDrawing(drawingText: string, theme: keyof typeof THEMES) {
    const installedDrawing = await drawWith("installed", drawingText, theme);
    const servedDrawing = await drawWith("served", drawingText, theme);
    assert.ok(installedDrawing.includes("flowchart-"), installedDrawing.slice(0, 200));
    assert.equal(servedDrawing, installedDrawing);
    assert.equal(await readSettingsOf("served"), await readSettingsOf("installed"));
}

registerBrowserHooks(import.meta.url, loadBothLibraries);

test("test_the_server_sends_mermaid_with_the_kept_settings_reader_and_asks_the_browser_to_check_again", async () => {
    const response = await fetch(`http://localhost:${SERVER_PORT}/mermaid.min.js`);
    assert.equal(await response.text(), patchMermaidScript(librarySource));
    assert.equal(response.headers.get("Cache-Control"), "no-cache");
});

test("test_a_small_diagram_draws_the_same_with_the_kept_settings_in_dark_and_light", async () => {
    const drawingText = await readDrawingText(smallDiagram);
    await assertSameDrawing(drawingText, "dark");
    await assertSameDrawing(drawingText, "light");
});

test("test_a_large_diagram_draws_the_same_with_the_kept_settings_in_dark_and_light", async () => {
    const drawingText = await readDrawingText(buildLargeDiagram(30));
    assert.ok(drawingText?.includes("B_31"), String(drawingText).slice(0, 200));
    await assertSameDrawing(drawingText, "dark");
    await assertSameDrawing(drawingText, "light");
});

const READ_ARROW_COLOR = "getComputedStyle(document.querySelector('#diagram path.flowchart-link')).stroke";
const READ_MERMAID_THEME = "mermaid.mermaidAPI.getConfig().theme";
const CLICK_THEME_BUTTON = "document.getElementById('lightDarkModeBtn').click()";

test("test_the_dark_light_button_changes_the_settings_of_the_next_drawing", async () => {
    await setEditorSource(smallDiagram);
    const darkArrowColor = await executeExpression<string>(READ_ARROW_COLOR);
    assert.equal(await executeExpression(READ_MERMAID_THEME), "dark");
    await executeExpression(CLICK_THEME_BUTTON);
    await waitForExpression(`${READ_ARROW_COLOR} !== ${JSON.stringify(darkArrowColor)}`);
    assert.equal(await executeExpression(READ_MERMAID_THEME), "default");
    await executeExpression(CLICK_THEME_BUTTON);
    await waitForExpression(`${READ_ARROW_COLOR} === ${JSON.stringify(darkArrowColor)}`);
    assert.equal(await executeExpression(READ_MERMAID_THEME), "dark");
});

const READ_NODE_FONT_SIZE = "getComputedStyle(document.querySelector('#diagram .node .nodeLabel')).fontSize";

test("test_a_font_size_setting_in_the_diagram_text_holds_for_its_own_drawing_only", async () => {
    const plainDiagram = 'flowchart TD\n  B_A["One block"]';
    await setEditorSource(plainDiagram);
    const usualFontSize = await executeExpression<string>(READ_NODE_FONT_SIZE);
    await setEditorSource('%%{init: {"themeVariables": {"fontSize": "31px"}}}%%\n' + plainDiagram);
    assert.equal(await executeExpression(READ_NODE_FONT_SIZE), "31px");
    await setEditorSource(plainDiagram + '\n  B_B["Another block"]');
    assert.equal(await executeExpression(READ_NODE_FONT_SIZE), usualFontSize);
});
