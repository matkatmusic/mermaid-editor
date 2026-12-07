import { SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";

function getNodeLines(): string[] {
    return [
        "flowchart TD",
        '  B_ONE["One"]',
        '  B_TWO["Two"]',
        '  B_THREE["Three"]',
        '  B_FOUR["Four"]',
        '  B_LONE["Lone"]',
        '  B_SPARE["Spare"]',
        '  Q_A{"A?"}',
        '  Q_B{{"B?"}}',
        '  Q_CHOICE_A_YES["Yes"]',
        '  Q_CHOICE_B_YES["Yes"]',
    ];
}

function getArrowAndClassLines(): string[] {
    return [
        "  B_ONE --> B_TWO",
        "  B_TWO --> B_THREE",
        "  B_THREE --> B_FOUR",
        "  B_FOUR --> Q_A",
        "  Q_A --> Q_CHOICE_A_YES",
        "  Q_CHOICE_A_YES --> Q_B",
        "  Q_B --> Q_CHOICE_B_YES",
        "  classDef red fill:#ff0000",
        "  classDef blue fill:#0000ff",
        "  class B_ONE,B_TWO red",
        "  class B_THREE blue",
    ];
}

function getEditorSource(): string {
    const lines = [...getNodeLines(), ...getArrowAndClassLines()];
    return lines.join("\n");
}

export async function selectNodesAfterLoadingFixtureDiagram(firstId: string, ...moreIds: string[]) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: getEditorSource() });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await dispatchMouseClickOnNode(firstId);
    for (const id of moreIds)
        await dispatchMouseClickOnNode(id, Modifier.Meta);
}

export async function dispatchClickAndWaitForEditorAction(selector: string) {
    await dispatchClickWithMouse(selector);
    await executeExpression("editorActionPromise");
}

export async function selectMultiNodeLevel(level: string) {
    await executeExpression(`(() => { const select = document.getElementById('multiNodeLevelSelect'); select.value = '${level}'; select.dispatchEvent(new Event('change')); })()`);
    await executeExpression("editorActionPromise");
}

export function readGraphValues(expression: string, ids: string[]) {
    return executeExpression<unknown[]>(`${JSON.stringify(ids)}.map((id) => { const node = getEditorGraph().nodes.get(id); return ${expression}; })`);
}

export function readSource() {
    return executeExpression<string>("codeBox.value");
}

export async function readArrows() {
    const source = await readSource();
    const lines = source.split("\n");
    const arrows: string[] = [];
    for (const line of lines) {
        const isArrow = line.includes("-->");
        if (isArrow)
            arrows.push(line.trim());
    }
    return arrows;
}

export function readPressedAlignButtons() {
    return executeExpression<string[]>("[...document.querySelectorAll('#multiNodeAlignRow button[aria-pressed=\"true\"]')].map((button) => button.dataset.justification ?? button.dataset.alignment)");
}

export function isShown(id: string) {
    return executeExpression<boolean>(`document.getElementById('${id}').checkVisibility({ visibilityProperty: true })`);
}

export function readText(id: string) {
    return executeExpression<string>(`document.getElementById('${id}').textContent`);
}

export function readHistoryLength() {
    return executeExpression<number>("state.editorHistory.length");
}
