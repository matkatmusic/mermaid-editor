import { SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send, waitForEditorAction, waitForExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getThreeBlocksSource() {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

async function loadFixtureDiagram() {
    return executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
}

// A load starts a new history. setEditorSource types the text, so it adds a history step.
export async function openThreeBlocks() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: getThreeBlocksSource() });
    await executeAndWaitForRender(loadFixtureDiagram);
}

async function setCaretAtEndOfBody() {
    const bodyLength = (await readBodyText()).length;
    await executeExpression(`codeBox.focus(); codeBox.setSelectionRange(${bodyLength}, ${bodyLength})`);
}

export async function waitForTypingBurstEnd() {
    await waitForExpression("state.typingBurstTimer === undefined");
    await waitForEditorAction();
}

export async function insertTextAtEndOfDrawer(text: string) {
    await setCaretAtEndOfBody();
    await send("Input.insertText", { text });
    await waitForTypingBurstEnd();
}

// One key for each character, with no pause between the keys.
export async function insertEachCharacterAtEndOfDrawer(text: string) {
    await setCaretAtEndOfBody();
    for (const character of text)
        await send("Input.insertText", { text: character });
}

export function readHistoryLength() {
    return executeExpression<number>("state.editorHistory.length");
}

export async function dispatchCommandZInDrawer() {
    await executeExpression("codeBox.focus()");
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
}

export function readBodyText() {
    return executeExpression<string>("codeBox.value.split('\\n%%%%====')[0]");
}

export function readIsBlockDrawn(id: string) {
    return executeExpression<boolean>(`!!document.querySelector('#diagram [id*="flowchart-${id}-"]')`);
}

export async function openThreeBlocksThenRemoveBlockB() {
    await openThreeBlocks();
    await dispatchMouseClickOnNode("B_B");
    await dispatchKeyPress(KeyName.Delete);
    await waitForEditorAction();
}

export async function triggerHistoryButtonClick(buttonId: string) {
    await executeExpression(`document.getElementById('${buttonId}').click()`);
    await waitForEditorAction();
}

export async function readDisabledStates(): Promise<{ undo: boolean; redo: boolean }> {
    return JSON.parse(await executeExpression<string>("JSON.stringify({ undo: document.getElementById('editorUndoBtn').disabled, redo: document.getElementById('editorRedoBtn').disabled })"));
}
