import { SERVER_PORT } from "../../browserHarness.ts";
import { executeExpression, executeAndWaitForRender, send, waitForEditorAction, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";

// export const DIAGRAM_NAME = "subgraph-inspector.mmd";
export function getDiagramName() {
    return "subgraph-inspector.mmd";
}
// const DIAGRAM = `flowchart TD
//   B_Start["Start"]
//   subgraph group [The group]
//     B_One["One in the group"]
//     B_Two["Two"]
//   end
//   subgraph other
//     B_Other["Other"]
//   end
//   B_Start --> group
//   B_One --> B_Two
//   group --> B_Other
//   classDef red fill:#ff0000,stroke:#000000
//   class group red`;
function getDiagramBlocksAndSubgraphs() {
    return `flowchart TD
  B_Start["Start"]
  subgraph SG_group [The group]
    B_One["One in the group"]
    B_Two["Two"]
  end
  subgraph SG_other
    B_Other["Other"]
  end`;
}

function getDiagramArrowsAndStyle() {
    return `  B_Start --> SG_group
  B_One --> B_Two
  SG_group --> B_Other
  classDef red fill:#ff0000,stroke:#000000
  class SG_group red`;
}

export function getDiagram() {
    return `${getDiagramBlocksAndSubgraphs()}\n${getDiagramArrowsAndStyle()}`;
}

export async function loadSubgraphDiagram() {
    await openEditorDrawer();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getDiagramName()}`, { method: "PUT", body: getDiagram() });
    await executeExpression("window.pageErrors = window.pageErrors ?? []; addEventListener('error', (event) => pageErrors.push(event.message)); addEventListener('unhandledrejection', (event) => pageErrors.push(String(event.reason)))");
    // await executeAndWaitForRender(() => executeExpression(`loadDiagram('${DIAGRAM_NAME}')`));
    function executeLoadDiagram() {
        return executeExpression(`loadDiagram('${getDiagramName()}')`);
    }
    await executeAndWaitForRender(executeLoadDiagram);
}

export async function clearPageErrorsThenLoadSubgraphDiagram() {
    await executeExpression("window.pageErrors.length = 0");
    await loadSubgraphDiagram();
}

// Click a subgraph with the real mouse, on its background or title.
export async function dispatchMouseClickOnSubgraph(id: string, place: "background" | "title") {
    const point: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        // const cluster = document.querySelector('#diagram g.cluster[id$="-\${id}"]');
        const cluster = document.querySelector('#diagram g.cluster[id$="-SG_${id}"]');
        cluster.scrollIntoView({ block: 'center', inline: 'center' });
        const box = cluster.querySelector('rect').getBoundingClientRect();
        const title = cluster.querySelector('.cluster-label').getBoundingClientRect();
        if ('${place}' === 'title')
            return { x: title.left + title.width / 2, y: title.top + title.height / 2 };
        return { x: box.left + 6, y: box.bottom - 6 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await waitForTwoFrames();
}

export async function setBoxValueAndPressEnter(boxId: string, value: string) {
    await executeExpression(`(() => {
        const box = document.getElementById('${boxId}');
        box.focus();
        box.value = ${JSON.stringify(value)};
        box.dispatchEvent(new Event('input'));
        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    })()`);
    await waitForEditorAction();
}

export function getInspectorFields() {
    return executeExpression("({ isShown: !document.getElementById('nodeInspector').hidden, name: document.getElementById('nodeNameInput').value, text: document.getElementById('nodeTextInput').value })");
}

// The diagram text without the metadata lines that every save adds.
export async function getSavedDiagram() {
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getDiagramName()}`)).text();
    return saved.split("%%%%====")[0].trimEnd();
}

export function getShownInspectorParts() {
    // Task 193: 'walkBackBtn' is in the header now, not an inspector part.
    // return executeExpression(`['nodeKindRow', 'nodeNotesRow', 'nodeClassRow', 'nodeLevelRow', 'destinationRow', 'walkBackBtn', 'nodeInspectorActions'].filter((id) => document.getElementById(id).getClientRects().length > 0 || id === 'nodeInspectorActions' && !document.getElementById(id).hidden)`);
    return executeExpression(`['nodeKindRow', 'nodeNotesRow', 'nodeClassRow', 'nodeLevelRow', 'destinationRow', 'nodeInspectorActions'].filter((id) => document.getElementById(id).getClientRects().length > 0 || id === 'nodeInspectorActions' && !document.getElementById(id).hidden)`);
}
