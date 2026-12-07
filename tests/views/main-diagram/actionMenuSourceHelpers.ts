// import { SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { writeFixtureOnDisk } from "../../editorHelpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

function getActionMenuBlockLines() {
    return [
        "flowchart TD",
        '  B_ONE["One"]',
        '  B_TWO["Two"]',
        '  B_THREE["Three"]',
        '  B_LONE["Lone"]',
        '  Q_ASK{"Ask?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
    ];
}

function getActionMenuArrowLines() {
    return [
        "  B_ONE --> B_TWO",
        "  B_TWO --> B_THREE",
        "  B_THREE --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_YES",
        "  Q_ASK --> Q_CHOICE_ASK_NO",
    ];
}

export function getActionMenuSource() {
    return [...getActionMenuBlockLines(), ...getActionMenuArrowLines()].join("\n");
}

export function getAddBlocks() {
    return ["Add Decision Block", "Add Static Block"];
}

export async function loadSourceIntoEditor(source: string) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    // await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source });
    await writeFixtureOnDisk(source);
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    // The page keeps the selection and the open menu of the test before.
    await executeExpression("selectEditorNode(null); document.getElementById('viewportMenu').hidden = true");
}

export function readSelectedIds() {
    return executeExpression<string[]>("(state.multiSelectedNodeIds.length ? state.multiSelectedNodeIds : [state.selectedEditorNodeId]).filter(Boolean)");
}
