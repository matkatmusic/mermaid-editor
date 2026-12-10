import { SERVER_PORT } from "../../browserHarness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchClickWithMouse } from "../../filteredRouteViewHelpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../realInput.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";

export function getNodes() {
    return [
        "flowchart TD",
        '  B_A["A"]',
        '  B_B["B"]',
        '  B_C["C"]',
        '  B_P["P"]',
    ];
}

export function getChain() {
    return [...getNodes(), '  B_A -- "go" --> B_B', "  B_B --> B_C"];
}

export function getDetached() {
    return [...getNodes(), '  B_A -- "go" --> B_C', "  B_B --> B_C"];
}

export async function loadLinesAndSelectNodes(lines: string[], firstId: string, ...moreIds: string[]) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: lines.join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await dispatchMouseClickOnNode(firstId);
    for (const id of moreIds)
        await dispatchMouseClickOnNode(id, Modifier.Meta);
}

export async function triggerClickAndWait(selector: string) {
    // The two buttons moved into the right-click menu (task 188).
    // const menuActionByButtonSelector: Record<string, string> = { "#multiDetachBtn": "detach-node", "#multiMergeBtn": "merge-node" };
    const menuActionByButtonSelector: Record<string, string> = { "#multiMergeBtn": "merge-node" };
    const menuAction = menuActionByButtonSelector[selector];
    if (menuAction) {
        await triggerInspectorAction(menuAction);
        return;
    }
    await dispatchClickWithMouse(selector);
    await executeExpression("editorActionPromise");
}

export function readBodyLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n%%%%====')[0].split('\\n')");
}

export function readButton(id: string) {
    return executeExpression<[boolean, boolean, string]>(`(() => { const button = document.getElementById('${id}'); return [button.checkVisibility({ visibilityProperty: true }), button.disabled, button.title]; })()`);
}

export function readHistoryLength() {
    return executeExpression<number>("state.editorHistory.length");
}
