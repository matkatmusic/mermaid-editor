
import { executeExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../realInput.ts";

// eslint-disable-next-line no-restricted-syntax -- node-text-line-breaks-hint.test.ts imports SOURCE and is outside this job
export const SOURCE = 'flowchart TD\n  B_A["Alpha"]\n  B_B["Beta"]\n  B_A --> B_B';

export async function selectNodeAndFocusBox(id: string, boxId: string) {
    await resetEditorFixture();
    await setEditorSource(SOURCE);
    await dispatchMouseClickOnNode(id);
    await executeExpression(`(() => { const box = document.getElementById('${boxId}'); box.focus(); box.select(); })()`);
}

export async function getSourceLines(): Promise<string[]> {
    return (await executeExpression<string>("codeBox.value")).split("\n");
}

export async function dispatchEnterKeyAndWaitForEditorWrite() {
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
}
