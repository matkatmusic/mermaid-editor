import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, send } from "../../cdp.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { readInspectorState } from "../../inspector-helpers.ts";

async function assertNodeTextTabWritesText() {
    await resetEditorFixture();
    // Step: click the Q1 question node, type a new label into the Text input, and press Tab.
    await dispatchNodeClick("Q_Q1");
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.value = 'Can I breathe?'; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); })()");
    await executeExpression("window.editorActionPromise");
    // Step: the diagram source has the new text.
    // const source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('Q_Q1{"Can I breathe?"}'));
}

async function writeNewTextIntoQ1TextInput() {
    // Step: select Q1, then type a new label into the Text input as a user would.
    await dispatchNodeClick("Q_Q1");
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    await send("Input.insertText", { text: "Can I pause?" });
}

async function dispatchMouseClickOnLetGoNode() {
    // Step: click the LetGo block node with a real mouse click, which blurs the Text input.
    // const point = JSON.parse(await executeExpression("JSON.stringify((() => { const el = document.querySelector('[id*=\"flowchart-B_LetGo-\"]'); el.scrollIntoView({ block: 'center', inline: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })())"));
    const point = JSON.parse(await executeExpression<string>("JSON.stringify((() => { const el = document.querySelector('[id*=\"flowchart-B_LetGo-\"]'); el.scrollIntoView({ block: 'center', inline: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })())")) as { x: number; y: number };
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
}

async function assertNodeTextClickAwayWritesTextAndKeepsClickedNodeSelected() {
    await resetEditorFixture();
    await writeNewTextIntoQ1TextInput();
    await dispatchMouseClickOnLetGoNode();
    // The page writes text one timer task after mouse-up.
    await waitForExpression(`codeBox.value.includes('Q_Q1{"Can I pause?"}')`);
    await executeExpression("window.editorActionPromise");
    // Step: the source has Q1's new text, and the clicked node is the selected one.
    // const source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('Q_Q1{"Can I pause?"}'));
    const inspector = await readInspectorState();
    assert.equal(inspector.title, "static block");
    assert.equal(inspector.text, "Let it go");
}

function registerEditorTextCommitTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_node_text_tab_writes_text", assertNodeTextTabWritesText);
    test("test_node_text_click_away_writes_text_and_keeps_clicked_node_selected", assertNodeTextClickAwayWritesTextAndKeepsClickedNodeSelected);
}

describe("editor text commit", registerEditorTextCommitTests);
