import { SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send, waitForEditorAction, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

function getDiagramName() {
    return "subgraph-prefix.mmd";
}

export function buildDiagram(id: string) {
    return `flowchart TD
  B_Start["Start"]
  subgraph ${id} [The group]
    B_One["One"]
  end
  B_End["End"]
  B_Start --> ${id}
  ${id} --> B_End
  style ${id} stroke:#ff0000
  classDef Question fill:#79d4fb,stroke:#000000
  class ${id} Question`;
}

export async function loadDiagramText(text: string) {
    await openEditorDrawer();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getDiagramName()}`, { method: "PUT", body: text });
    await executeExpression("window.pageErrors = window.pageErrors ?? []; addEventListener('error', (event) => pageErrors.push(event.message)); addEventListener('unhandledrejection', (event) => pageErrors.push(String(event.reason)))");
    await executeExpression("window.pageErrors.length = 0");
    await executeAndWaitForRender(loadDiagramInBrowser);
}

function loadDiagramInBrowser() {
    return executeExpression(`loadDiagram('${getDiagramName()}')`);
}

export function listDrawnNodeIds() {
    return executeExpression<string>("[...document.querySelectorAll('#diagram g.node')].map((node) => node.id.replace(/^.*flowchart-/, '').replace(/-\\d+$/, '')).sort().join(',')");
}

// The diagram text without the metadata lines that every save adds.
export async function getSavedDiagram() {
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getDiagramName()}`)).text();
    return saved.split("%%%%====")[0].trimEnd();
}

// The status text says "Saved" only after the file is written.
export async function saveDiagramByClickingSaveButton() {
    await executeExpression("document.getElementById('status').textContent = ''; document.getElementById('saveBtn').click()");
    await waitForExpression(`document.getElementById('status').textContent === 'Saved ${getDiagramName()}'`);
}

export async function selectSubgraphWithMouse(id: string) {
    const point: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const cluster = document.querySelector('#diagram g.cluster[id$="-${id}"]');
        cluster.scrollIntoView({ block: 'center', inline: 'center' });
        const box = cluster.querySelector('rect').getBoundingClientRect();
        return { x: box.left + 6, y: box.bottom - 6 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await waitForTwoFrames();
    await waitForEditorAction();
}

export async function fillNameInputAndPressEnter(value: string) {
    await executeExpression(`(() => {
        const box = document.getElementById('nodeNameInput');
        box.focus();
        box.value = ${JSON.stringify(value)};
        box.dispatchEvent(new Event('input'));
        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    })()`);
    await waitForEditorAction();
}

export function getInspectorFields() {
    return executeExpression("({ name: document.getElementById('nodeNameInput').value, result: document.getElementById('nodeNameCheck').textContent, text: document.getElementById('nodeTextInput').value })");
}

export function countSelectedSubgraphs(id: string) {
    return executeExpression(`document.querySelectorAll('#diagram g.cluster.editor-selected[id$="-${id}"]').length`);
}

export function buildLineFormDiagram(subgraphLine: string, arrowEnd: string) {
    return `flowchart TD
  B_Start["Start"]
  ${subgraphLine}
    B_One["One"]
  end
${arrowEnd}`;
}
