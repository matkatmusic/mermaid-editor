import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SERVER_PORT, registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { setEditorSource } from "../../editorHelpers.ts";
import { replaceMermaidSettingsReader } from "../../../source/app/mermaidScript.ts";

type ThemeName = "dark" | "light";

function readLibrarySource() {
    return readFileSync(join(process.cwd(), "node_modules/mermaid/dist/mermaid.min.js"), "utf8");
}

function readSmallDiagram() {
    return readFileSync(join(process.cwd(), "..", "diagrams", "say-something-or-let-it-go.mmd"), "utf8");
}

function getThemes() {
    const darkColors = { primaryColor: "#ececff", nodeBkg: "#ececff", mainBkg: "#ececff", primaryTextColor: "#000", nodeTextColor: "#000", primaryBorderColor: "#9370db", nodeBorder: "#9370db" };
    return {
        dark: { theme: "dark", themeVariables: darkColors },
        light: { theme: "default", themeVariables: {} },
    };
}

// Class lines, decisions, line breaks, code marks and arrow labels, as in the user's large diagrams.
function buildLargeDiagram(stepCount: number) {
    const lines = ["flowchart TD", "classDef done fill:#0a0,stroke:#050"];
    for (let step = 1; step <= stepCount; step++) {
        lines.push(`  B_${step}["Step ${step}:<br/>#96;for( file in files ) { ... }#96;"]`);
        lines.push(`  Q_${step}{"Is step ${step} done?"}`);
        lines.push(`  B_${step} --> Q_${step}`);
        // A decision straight to a block is a problem in the diagram text, so a choice sits between.
        // lines.push(`  Q_${step} -- "yes" --> B_${step + 1}`);
        // lines.push(`  Q_${step} -- "no" --> B_${step}`);
        lines.push(`  Q_CHOICE_${step}_YES["yes"]`);
        lines.push(`  Q_CHOICE_${step}_NO["no"]`);
        lines.push(`  Q_${step} -- "yes" --> Q_CHOICE_${step}_YES --> B_${step + 1}`);
        lines.push(`  Q_${step} -- "no" --> Q_CHOICE_${step}_NO --> B_${step}`);
        lines.push(`  class B_${step} done`);
    }
    lines.push(`  B_${stepCount + 1}["End"]`);
    return lines.join("\n");
}

// Loads the library as served and as installed, side by side.
async function loadBothLibraries() {
    const librarySource = readLibrarySource();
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

async function renderWith(library: "installed" | "served", drawingText: string, theme: ThemeName) {
    const options = { startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000, maxEdges: 1500, flowchart: { wrappingWidth: 600, minNodeWidth: 0 }, ...getThemes()[theme] };
    return executeExpression<string>(`(async () => {
        window.bothLibraries.${library}.initialize(${JSON.stringify(options)});
        return (await window.bothLibraries.${library}.render("keptSettingsCheck", ${JSON.stringify(drawingText)})).svg;
    })()`);
}

function readSettingsOf(library: "installed" | "served") {
    return executeExpression<string>(`JSON.stringify(window.bothLibraries.${library}.mermaidAPI.getConfig(), (key, value) => typeof value === "function" ? value.toString() : value)`);
}

async function assertSameDrawing(drawingText: string, theme: ThemeName) {
    const installedDrawing = await renderWith("installed", drawingText, theme);
    const servedDrawing = await renderWith("served", drawingText, theme);
    assert.ok(installedDrawing.includes("flowchart-"), installedDrawing.slice(0, 200));
    assert.equal(servedDrawing, installedDrawing);
    assert.equal(await readSettingsOf("served"), await readSettingsOf("installed"));
}

async function assertServerSendsMermaidWithKeptSettingsReaderAndAsksBrowserToCheckAgain() {
    const response = await fetch(`http://localhost:${SERVER_PORT}/mermaid.min.js`);
    assert.equal(await response.text(), replaceMermaidSettingsReader(readLibrarySource()));
    assert.equal(response.headers.get("Cache-Control"), "no-cache");
}

async function assertSmallDiagramDrawsTheSameWithKeptSettingsInDarkAndLight() {
    const drawingText = await readDrawingText(readSmallDiagram());
    await assertSameDrawing(drawingText, "dark");
    await assertSameDrawing(drawingText, "light");
}

async function assertLargeDiagramDrawsTheSameWithKeptSettingsInDarkAndLight() {
    const drawingText = await readDrawingText(buildLargeDiagram(30));
    assert.ok(drawingText?.includes("B_31"), String(drawingText).slice(0, 200));
    await assertSameDrawing(drawingText, "dark");
    await assertSameDrawing(drawingText, "light");
}

async function assertDarkLightButtonChangesSettingsOfNextDrawing() {
    const readArrowColor = "getComputedStyle(document.querySelector('#diagram path.flowchart-link')).stroke";
    const readMermaidTheme = "mermaid.mermaidAPI.getConfig().theme";
    const clickThemeButton = "document.getElementById('lightDarkModeBtn').click()";
    await setEditorSource(readSmallDiagram());
    const darkArrowColor = await executeExpression<string>(readArrowColor);
    assert.equal(await executeExpression(readMermaidTheme), "dark");
    await executeExpression(clickThemeButton);
    await waitForExpression(`${readArrowColor} !== ${JSON.stringify(darkArrowColor)}`);
    assert.equal(await executeExpression(readMermaidTheme), "default");
    await executeExpression(clickThemeButton);
    await waitForExpression(`${readArrowColor} === ${JSON.stringify(darkArrowColor)}`);
    assert.equal(await executeExpression(readMermaidTheme), "dark");
}

async function assertFontSizeSettingInDiagramTextHoldsForItsOwnDrawingOnly() {
    const readNodeFontSize = "getComputedStyle(document.querySelector('#diagram .node .nodeLabel')).fontSize";
    const plainDiagram = 'flowchart TD\n  B_A["One block"]';
    await setEditorSource(plainDiagram);
    const usualFontSize = await executeExpression<string>(readNodeFontSize);
    await setEditorSource('%%{init: {"themeVariables": {"fontSize": "31px"}}}%%\n' + plainDiagram);
    assert.equal(await executeExpression(readNodeFontSize), "31px");
    await setEditorSource(plainDiagram + '\n  B_B["Another block"]');
    assert.equal(await executeExpression(readNodeFontSize), usualFontSize);
}

function main() {
    registerBrowserHooks(import.meta.url, loadBothLibraries);
    test("test_the_server_sends_mermaid_with_the_kept_settings_reader_and_asks_the_browser_to_check_again", assertServerSendsMermaidWithKeptSettingsReaderAndAsksBrowserToCheckAgain);
    test("test_a_small_diagram_draws_the_same_with_the_kept_settings_in_dark_and_light", assertSmallDiagramDrawsTheSameWithKeptSettingsInDarkAndLight);
    test("test_a_large_diagram_draws_the_same_with_the_kept_settings_in_dark_and_light", assertLargeDiagramDrawsTheSameWithKeptSettingsInDarkAndLight);
    test("test_the_dark_light_button_changes_the_settings_of_the_next_drawing", assertDarkLightButtonChangesSettingsOfNextDrawing);
    test("test_a_font_size_setting_in_the_diagram_text_holds_for_its_own_drawing_only", assertFontSizeSettingInDiagramTextHoldsForItsOwnDrawingOnly);
}

if (import.meta.main) {
    main();
}
