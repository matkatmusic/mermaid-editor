import { readFileSync } from "node:fs";
import { join } from "node:path";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { executeExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";

export function getTwoStartNodesText() {
    return readFileSync(join(import.meta.dirname, "..", "..", "puzzle-solver-rules-phone.fixture.mmd"), "utf8");
}

export function getStartPrompt() {
    return "Select a starting node to walk a path through that diagram";
}

export function getOneStartNodeText() {
    return [
        "flowchart TD",
        '  B_ONLY_START["Only start"]',
        '  Q_ONLY_ASK{"Ask?"}',
        '  Q_CHOICE_ONLY_ASK_YES["Yes"]',
        '  Q_CHOICE_ONLY_ASK_NO["No"]',
        '  B_ONLY_END["End"]',
        "  B_ONLY_START --> Q_ONLY_ASK",
        "  Q_ONLY_ASK --> Q_CHOICE_ONLY_ASK_YES --> B_ONLY_END",
        "  Q_ONLY_ASK --> Q_CHOICE_ONLY_ASK_NO --> B_ONLY_END",
        "",
    ].join("\n");
}

export async function openDiagramText(text: string) {
    await resetEditorFixture();
    await executeExpression("window.capturedErrors = []; window.addEventListener('error', (event) => window.capturedErrors.push(String(event.message))); window.addEventListener('unhandledrejection', (event) => window.capturedErrors.push('rejection: ' + String(event.reason && event.reason.message || event.reason)));");
    await executeExpression(`renderOpenedFile('/tmp/phone-click-path.mmd', ${JSON.stringify(text)})`);
    // await waitMilliseconds(1000);
}

export async function listPhoneNodeIds(): Promise<string[]> {
    // return executeExpression("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id]')].map(el => el.dataset.nodeId))").then(JSON.parse);
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id]')].map(el => el.dataset.nodeId))").then(JSON.parse);
}

export async function readPhoneText(): Promise<string> {
    return executeExpression("document.getElementById('phoneDiagram').textContent.trim()");
}

export async function dispatchPhoneNodeClick(id: string) {
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(500);
}
