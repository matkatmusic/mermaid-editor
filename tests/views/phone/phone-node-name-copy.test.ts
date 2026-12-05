import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForScrollEnd, executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { LONG_NAME, selectYesAnswer, dispatchMouseClickOnElement, openNodeNamesDiagram } from "./phone-node-name-helpers.ts";

async function assertRealClickOnCopyButtonCopiesFullNodeNameAndChangesNothingElse() {
    await openNodeNamesDiagram();
    // An answer scrolls the main view smoothly; that scroll must end before the view is read.
    await executeAndWaitForScrollEnd("#output", selectYesAnswer);
    // The test reads what the page writes to the clipboard.
    await executeExpression("window.copied = []; navigator.clipboard.writeText = async (text) => { window.copied.push(text); };");
    const readView = "JSON.stringify([selectedEditorNodeId, phonePath, codeBox.value, document.getElementById('phoneHistory').scrollTop, document.getElementById('phoneFooter').scrollTop, document.getElementById('output').scrollTop, document.querySelector('#phoneDiagram').innerHTML])";
    await executeExpression("document.getElementById('phoneHistory').scrollTop = 0");
    const viewBefore = await executeExpression(readView);
    await dispatchMouseClickOnElement(`#phoneDiagram [data-copy-name="${LONG_NAME}"]`);
    assert.deepEqual(await executeExpression("window.copied"), [LONG_NAME]);
    assert.equal(await executeExpression(readView), viewBefore);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_real_click_on_the_copy_button_copies_the_full_node_name_and_changes_nothing_else", assertRealClickOnCopyButtonCopiesFullNodeNameAndChangesNothingElse);
}

if (import.meta.main) {
    main();
}
