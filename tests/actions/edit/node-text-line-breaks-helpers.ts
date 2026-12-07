/* eslint-disable check-file/filename-naming-convention -- a rename would edit the importing files outside this job */
import { executeExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";

// eslint-disable-next-line no-restricted-syntax -- node-text-line-breaks-hint.test.ts imports SOURCE and is outside this job
export const SOURCE = 'flowchart TD\n  B_A["Alpha"]\n  B_B["Beta"]\n  B_A --> B_B';

export async function selectNodeAndFocusBox(id: string, boxId: string) {
    await resetEditorFixture();
    await setEditorSource(SOURCE);
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(300);
    await executeExpression(`(() => { const box = document.getElementById('${boxId}'); box.focus(); box.select(); })()`);
}

export async function getSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
}

export async function dispatchEnterKeyAndWaitForEditorWrite() {
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
}
