import { SERVER_PORT } from "../../browserHarness.ts";
import { executeAndWaitForRender, executeExpression, send, waitForEditorAction } from "../../cdp.ts";
// import { openEditorDrawer, selectEditorNode } from "../../editor-helpers.ts";
import { selectEditorNode, setEditorSource } from "../../editorHelpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { KeyName, Modifier, dispatchMouseClickOnNode } from "../../realInput.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";
import { closeActionMenu, openActionMenuOnSelection, readActionMenuTexts } from "../../actionMenuHelpers.ts";

function getDiagramBlockLines() {
    return [
        'flowchart TD',
        '  B_TOP["Top"]',
        '  B_MIDDLE["Middle"]',
        '  B_END["End"]',
        '  Q_ASK{"Ask?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_AFTER_YES["After yes"]',
        '  B_AFTER_NO["After no"]',
    ];
}

function getDiagramArrowLines() {
    return [
        '  B_TOP --> B_MIDDLE --> B_END',
        '  B_END --> Q_ASK',
        '  Q_ASK --> Q_CHOICE_ASK_YES',
        '  Q_ASK --> Q_CHOICE_ASK_NO',
        '  Q_CHOICE_ASK_YES --> B_AFTER_YES',
        '  Q_CHOICE_ASK_NO -- "later" --> B_AFTER_NO',
    ];
}

export function getDiagramText() {
    return [...getDiagramBlockLines(), ...getDiagramArrowLines()].join('\n');
}

export function getAllArrows() {
    return [
        'B_END>Q_ASK', 'B_MIDDLE>B_END', 'B_TOP>B_MIDDLE', 'Q_ASK>Q_CHOICE_ASK_NO', 'Q_ASK>Q_CHOICE_ASK_YES',
        'Q_CHOICE_ASK_NO>B_AFTER_NO', 'Q_CHOICE_ASK_YES>B_AFTER_YES',
    ];
}

function loadFixtureDiagramInBrowser() {
    return executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
}

export async function openDiagram() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: getDiagramText() });
    await executeAndWaitForRender(loadFixtureDiagramInBrowser);
}

export function readDrawnArrows() {
    return executeExpression<string[]>(`(() => {
        const ids = [...getEditorGraph().nodes.keys()];
        const drawn = [...document.querySelectorAll('#diagram path.flowchart-link')].map((path) => path.dataset.id);
        const arrows = [];
        for (const from of ids)
            for (const to of ids)
                if (drawn.some((id) => id.startsWith('L_' + from + '_' + to + '_')))
                    arrows.push(from + '>' + to);
        return arrows.sort();
    })()`);
}

export function readBodyLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n%%%%====')[0].split('\\n')");
}

export function listLinesWithout(...removedLines: string[]) {
    const keptLines: string[] = [];
    for (const line of getDiagramText().split('\n')) {
        const isRemovedLine = removedLines.includes(line);
        if (!isRemovedLine)
            keptLines.push(line);
    }
    return keptLines;
}

export async function triggerDisconnectChildOnNode(id: string) {
    await selectEditorNode(id);
    // await executeExpression(`document.querySelector('#nodeInspectorButtonsRow button[data-action="remove-disconnect-child"]').click()`);
    // await waitForEditorAction();
    await triggerInspectorAction("remove-disconnect-child");
}

export async function dispatchDeleteKeyPress(key: typeof KeyName.Delete | typeof KeyName.Backspace, modifiers: number) {
    const keyEvent = { key, code: key, windowsVirtualKeyCode: key === "Delete" ? 46 : 8, modifiers };
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...keyEvent });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...keyEvent });
    await waitForEditorAction();
}

export function readDecisionAndChoiceIds() {
    return executeExpression<string[]>("[...getEditorGraph().nodes.keys()].filter((id) => id.startsWith('Q_'))");
}

export async function openLines(lines: string[]) {
    await openDiagram();
    await setEditorSource(lines.join('\n'));
}

export async function removeWithDeleteKey(lines: string[], id: string) {
    await openLines(lines);
    await dispatchMouseClickOnNode(id);
    await dispatchDeleteKeyPress(KeyName.Delete, Modifier.None);
}

// The text itself: a drawing does not show an arrow to a removed id.
export async function readArrowLines() {
    const arrowLines: string[] = [];
    for (const line of await readBodyLines()) {
        const isArrowLine = line.includes('-->');
        if (isArrowLine)
            arrowLines.push(line);
    }
    return arrowLines.sort();
}

export function getFourBlocks() {
    return ['flowchart TD', '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_D["D"]'];
}

export function getOneDecision() {
    return ['flowchart TD', '  B_A["A"]', '  B_C["C"]', '  B_D["D"]', '  B_O["O"]', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]'];
}

export async function readMenuRemoveTexts() {
    await openActionMenuOnSelection();
    const removeTexts: string[] = [];
    for (const text of await readActionMenuTexts()) {
        const isRemoveText = text.startsWith("Remove");
        if (isRemoveText)
            removeTexts.push(text);
    }
    await closeActionMenu();
    return removeTexts;
}

export async function removeChoiceByButton(id: string) {
    await selectEditorNode(id);
    // await executeExpression(`document.querySelector('#nodeInspectorButtonsRow button[data-action="remove-choice"]').click()`);
    // await waitForEditorAction();
    await triggerInspectorAction("remove-choice");
}
