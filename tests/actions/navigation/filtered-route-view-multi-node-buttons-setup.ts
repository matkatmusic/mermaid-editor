import assert from "node:assert/strict";
import { SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { FilteredRouteViewChoice, selectFilteredRouteView, readErrorLog } from "../../filtered-route-view-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";

function getSourceNodeLines(): string[] {
    // B_C has two parents because of the loop. B_S stays a start block after a merge.
    return [
        "flowchart TD",
        '  B_P["P"]',
        '  B_S["S"]',
        '  B_C["C"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_ASK_AGAIN["again"]',
        '  Q_CHOICE_ASK_DONE["done"]',
        '  B_R["R"]',
        '  B_END["End"]',
    ];
}

function getSourceArrowLines(): string[] {
    return [
        "  B_P --> B_C",
        "  B_S --> B_C",
        "  B_C --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_AGAIN",
        "  Q_ASK --> Q_CHOICE_ASK_DONE",
        "  Q_CHOICE_ASK_AGAIN --> B_R",
        "  B_R --> B_C",
        "  Q_CHOICE_ASK_DONE --> B_END",
    ];
}

export function getSourceLines(): string[] {
    return [...getSourceNodeLines(), ...getSourceArrowLines()];
}

export function getChainLines(): string[] {
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', "  B_A --> B_B", "  B_B --> B_C"];
}

export function createNodeClickAction(nodeId: string) {
    return () => dispatchMouseClickOnNode(nodeId);
}

// async function clickButtonInView(view: string, selectedIds: string[], buttonId: string, source: string[] = SOURCE) {
export async function executeMenuActionInView(view: string, selectedIds: string[], menuAction: string, source: string[] = getSourceLines()) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: source.join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await selectFilteredRouteView(view as typeof FilteredRouteViewChoice.OnePath);
    const [firstId, ...moreIds] = selectedIds;
    // A plain click starts a render; in the downstream view it also turns the filter on.
    await executeAndWaitForRender(createNodeClickAction(firstId!));
    for (const id of moreIds)
        await dispatchMouseClickOnNode(id, Modifier.Meta);
    // await dispatchClickWithMouse(`#${buttonId}`);
    // await executeExpression("editorActionPromise");
    await triggerInspectorAction(menuAction);
}

export async function assertViewIsOffWithSelectionKept(selectedIds: string[]) {
    assert.equal(await executeExpression("state.filteredRouteView"), null);
    assert.equal(await executeExpression("document.getElementById('filteredRouteViewSelect').value"), "all");
    assert.equal(await executeExpression("codeBox.readOnly"), false);
    assert.equal(await readErrorLog(), "");
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), selectedIds.join("\n"));
}
