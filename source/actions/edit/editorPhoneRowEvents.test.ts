import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getThreeBlockChainSource() {
    return `flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C\n`;
}

async function assertClickingPhoneBlockRowSelectsThatNode() {
    // Scenario: a click on a phone block row makes that node the selected node of the editor.
    await resetEditorFixture();
    await setEditorSource(getThreeBlockChainSource());
    // click the phone row of block B_B.
    await executeExpression(`document.querySelector('#phoneDiagram .phone-block[data-node-id="B_B"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    // the Node inspector shows B_B as the selected node.
    const selectedNodeText = await executeExpression<string>("document.getElementById('selectedNode').textContent");
    assert.equal(selectedNodeText, "B_B");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_a_phone_block_row_selects_that_node_in_the_editor", assertClickingPhoneBlockRowSelectsThatNode);
}

if (import.meta.main) {
    main();
}
