import { SERVER_PORT } from "../../browserHarness.ts";
import { executeExpression, send, waitForExpression, waitForFunction } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";
import { loadEditorFixtureSource } from "../../fixtures.ts";

export function getIsPhoneVisibleExpression(): string {
    return "document.getElementById('phoneWorkspace').checkVisibility()";
}

export function getReadDiagramWidthExpression(): string {
    return "document.getElementById('output').getBoundingClientRect().width";
}

export function getReadInspectorSizesExpression(): string {
    return "JSON.stringify([...new Set([...document.querySelectorAll('#nodeInspector label, #nodeInspector span, #nodeInspector input, #nodeInspector textarea, #nodeInspector select, #nodeInspector #classPickerBtn')].filter((each) => each.checkVisibility() && !each.classList.contains('inspector-hint')).map((each) => getComputedStyle(each).fontSize))])";
}

export function getReadDrawerSizesExpression(): string {
    return "JSON.stringify([...new Set([...document.querySelectorAll('#code .cm-line, #code .cm-lineNumbers .cm-gutterElement')].map((each) => getComputedStyle(each).fontSize))])";
}

// The largest distance between the top of a shown line number and the top of its line.
export function getReadLineNumberOffsetExpression(): string {
    return `(() => {
    const numberTops = [...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].filter((each) => each.style.visibility !== 'hidden').map((each) => each.getBoundingClientRect().top);
    const lineTops = [...document.querySelectorAll('#code .cm-line')].map((each) => each.getBoundingClientRect().top);
    return Math.max(...lineTops.map((top, index) => Math.abs(top - numberTops[index])));
})()`;
}

export function getFirstViewChoices(): string {
    return "true 12px 11px 12 11";
}

async function refreshPage() {
    await send("Page.navigate", { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction("loadDiagram");
    await waitForExpression("state.watcher !== null");
}

export async function resetPageToDefaults() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await refreshPage();
    await openEditorDrawer();
    await resetEditorFixture();
}

export async function readFileText(name: string) {
    return (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`)).text();
}

export function waitForTextInFile(name: string, text: string) {
    return waitForExpression(`fetch('/api/diagrams/${name}').then((response) => response.text()).then((fileText) => fileText.includes(${JSON.stringify(text)}))`);
}

// Writes the editor fixture under another name, with these keys added to its saved view block, and opens it.
export async function openFileWithViewChoices(name: string, choices: object) {
    const text = loadEditorFixtureSource().replace('%% {"fileFormatVersion":2,', `%% {"fileFormatVersion":2,${JSON.stringify(choices).slice(1, -1)},`);
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`, { method: "PUT", body: text });
    await executeExpression(`loadDiagram('${name}')`);
}

export function readShownViewChoices() {
    return executeExpression<string>(`[${getIsPhoneVisibleExpression()}, getComputedStyle(document.querySelector('#code .cm-line')).fontSize, getComputedStyle(document.getElementById('nodeInspector')).fontSize, document.getElementById('drawerFontSizeSelect').value, document.getElementById('inspectorFontSizeSelect').value].join(' ')`);
}

export function setFontSizeSelectValue(selectId: string, size: number) {
    return executeExpression(`(() => { const select = document.getElementById('${selectId}'); select.value = '${size}'; select.dispatchEvent(new Event('change')); })()`);
}

export async function readList(expression: string): Promise<string[]> {
    return JSON.parse(await executeExpression<string>(expression)) as string[];
}

export function readStyle(selector: string) {
    return executeExpression<string>(`(() => { const style = getComputedStyle(document.querySelector('${selector}')); return [style.fontSize, style.padding, style.borderStyle, style.borderRadius, style.backgroundColor, style.color].join('|'); })()`);
}
