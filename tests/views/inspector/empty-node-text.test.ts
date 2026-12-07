import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";

async function clearTextOfTestBlock() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_TEST["TEST"]');
    await dispatchMouseClickOnNode("B_TEST");
    // execCommand counts as the user's edit, so leaving the field fires 'change'.
    await executeExpression("document.getElementById('nodeTextInput').focus(); document.getElementById('nodeTextInput').select(); document.execCommand('delete')");
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "");
}

async function assertEmptyTextIsSavedAndDrawnAsTheName() {
    await executeExpression("editorActionPromise");
    await waitForExpression(`readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-B_TEST-"]')) === 'B_TEST'`);
    assert.equal(await executeExpression("codeBox.value.split('\\n')[1]"), '  B_TEST[""]');
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`)).text();
    assert.ok(saved.includes('B_TEST[""]'), saved);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
}

async function assertLeavingTheFieldSavesAnEmptyNodeText() {
    await clearTextOfTestBlock();
    await executeExpression("document.getElementById('nodeTextInput').blur()");
    await assertEmptyTextIsSavedAndDrawnAsTheName();
}

async function assertTheTabKeySavesAnEmptyNodeText() {
    await clearTextOfTestBlock();
    await dispatchKeyPress(KeyName.Tab);
    await assertEmptyTextIsSavedAndDrawnAsTheName();
}

async function assertTheEnterKeySavesAnEmptyNodeText() {
    await clearTextOfTestBlock();
    await dispatchKeyPress(KeyName.Enter);
    await assertEmptyTextIsSavedAndDrawnAsTheName();
}

async function assertWalkBackShowsTheNameOfAParentWithAnEmptyText() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_ONE[""]\n  B_TWO["Two"]\n  B_END["End"]\n  B_ONE --> B_END\n  B_TWO --> B_END');
    await dispatchMouseClickOnNode("B_END");
    await executeExpression("document.getElementById('walkBackBtn').click()");
    assert.equal(await executeExpression("document.querySelector('#walkBackChoices button[data-node-id=\"B_ONE\"]').textContent"), "B_ONE");
    await executeExpression("document.getElementById('walkBackCancelBtn').click()");
}

async function assertATypedEmptyTextBecomesOneUndoStep() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_TEST["TEST"]');
    await executeExpression("codeBox.value = 'flowchart TD\\n  B_TEST[\"\"]'; codeBox.dispatchEvent(new Event('input'))");
    await waitForExpression("editorHistory.length === 2");
}

async function assertThePhoneViewShowsTheNameOfABlockWithAnEmptyText() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_TEST[""]');
    await dispatchMouseClickOnNode("B_TEST");
    await waitForRender();
    assert.equal(await executeExpression(`readPhoneDrawnText(document.querySelector('#phoneDiagram [data-node-id="B_TEST"]'))`), "B_TEST");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_leaving_the_field_saves_an_empty_node_text", assertLeavingTheFieldSavesAnEmptyNodeText);
    test("test_the_tab_key_saves_an_empty_node_text", assertTheTabKeySavesAnEmptyNodeText);
    test("test_the_enter_key_saves_an_empty_node_text", assertTheEnterKeySavesAnEmptyNodeText);
    test("test_walk_back_shows_the_name_of_a_parent_with_an_empty_text", assertWalkBackShowsTheNameOfAParentWithAnEmptyText);
    test("test_a_typed_empty_text_becomes_one_undo_step", assertATypedEmptyTextBecomesOneUndoStep);
    test("test_the_phone_view_shows_the_name_of_a_block_with_an_empty_text", assertThePhoneViewShowsTheNameOfABlockWithAnEmptyText);
}

if (import.meta.main) {
    main();
}
