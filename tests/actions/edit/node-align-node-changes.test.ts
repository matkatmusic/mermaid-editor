import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";
import { BODY, loadSource, readAlignLines } from "./node-align-helpers.ts";

async function assertRemovingNodeRemovesItsAlignLine() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_END","alignment":"top","justification":"left"}\n%% ==props==: {"blockId":"B_START","alignment":"bottom","justification":"right"}`);
    await dispatchMouseClickOnNode("B_END");
    // await waitMilliseconds(300);
    await executeExpression("window.removeBlock(); window.editorActionPromise");
    // await waitMilliseconds(500);
    assert.deepEqual(await readAlignLines(), ['%% ==props==: {"blockId":"B_START","alignment":"bottom","justification":"right"}']);
}

async function assertRenamingNodeRenamesItsAlignLine() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_END","alignment":"top","justification":"left"}`);
    await dispatchMouseClickOnNode("B_END");
    // await waitMilliseconds(300);
    await executeExpression("(() => { const input = document.getElementById('nodeNameInput'); input.focus(); input.select(); })()");
    for (const character of "FINISH")
        await send("Input.dispatchKeyEvent", { type: "char", text: character, key: character });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
    assert.deepEqual(await readAlignLines(), ['%% ==props==: {"blockId":"B_FINISH","alignment":"top","justification":"left"}']);
}

function registerNodeChangeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_removing_a_node_removes_its_align_line", assertRemovingNodeRemovesItsAlignLine);
    test("test_renaming_a_node_renames_its_align_line", assertRenamingNodeRenamesItsAlignLine);
}

describe("node changes keep align lines in step", registerNodeChangeTests);
