import { executeExpression, send, waitForTwoFrames } from "../../cdp.ts";
import { resetEditorFixture, selectEditorNode, setEditorSource } from "../../editorHelpers.ts";
import { KeyName, Modifier, dispatchKeyPress } from "../../realInput.ts";

export function getFindPanelSelector(): string {
    return "#code .cm-panel.cm-search";
}

// The page lives across tests, so close the find box and forget the block of an earlier test.
export async function resetEditorForFindTest() {
    const twoBlocks = 'flowchart TD\n  B_A["Old label"]\n  B_B["B"]\n  B_A --> B_B';
    await resetEditorFixture();
    await setEditorSource(twoBlocks);
    await executeExpression(`document.querySelector('${getFindPanelSelector()} button[name=close]')?.click()`);
    await selectEditorNode(null);
}

async function selectSourceStart() {
    await executeExpression("codeBox.focus(); codeBox.setSelectionRange(0, 0)");
}

export async function openFindPanelFromSource() {
    await selectSourceStart();
    await dispatchKeyPress(KeyName.F, Modifier.Meta);
    await waitForTwoFrames();
}

export async function countFindPanels() {
    return executeExpression<number>(`document.querySelectorAll('${getFindPanelSelector()}').length`);
}

// The find box keeps typed text only after the field loses focus.
export async function fillFindField(fieldName: string, text: string) {
    await executeExpression(`document.querySelector('${getFindPanelSelector()} input[name=${fieldName}]').select()`);
    await send("Input.insertText", { text });
    await executeExpression("document.activeElement.blur()");
}
