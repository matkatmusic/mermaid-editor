import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getTwoBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

async function test_assertPageHasAnEditorActionPromiseAtLoad(): Promise<void> {
    // Scenario: window.editorActionPromise is a promise before any action runs.
    await resetEditorFixture();
    const isPromise = await executeExpression<boolean>("window.editorActionPromise instanceof Promise");
    assert.equal(isPromise, true);
}

async function test_assertSelectEditorNodeShowsTheNodeIdInTheSelectedNodeBox(): Promise<void> {
    // Scenario: selecting a node writes its id into the selected node box and opens the node actions.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    await executeExpression("window.selectEditorNode('B_A')");
    const selectedText = await executeExpression<string>("document.getElementById('selectedNode').textContent");
    assert.equal(selectedText, "B_A");
    const actionsAreOpen = await executeExpression<boolean>("document.getElementById('nodeActions').classList.contains('open')");
    assert.equal(actionsAreOpen, true);
}

async function test_assertSelectEditorNodeWithNullClosesTheNodeActions(): Promise<void> {
    // Scenario: selecting nothing clears the selected node box and closes the node actions.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    await executeExpression("window.selectEditorNode('B_A')");
    await executeExpression("window.selectEditorNode(null)");
    const selectedText = await executeExpression<string>("document.getElementById('selectedNode').textContent");
    assert.equal(selectedText, "");
    const actionsAreOpen = await executeExpression<boolean>("document.getElementById('nodeActions').classList.contains('open')");
    assert.equal(actionsAreOpen, false);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_page_has_an_editor_action_promise_at_load", test_assertPageHasAnEditorActionPromiseAtLoad);
    test("test_select_editor_node_shows_the_node_id_in_the_selected_node_box", test_assertSelectEditorNodeShowsTheNodeIdInTheSelectedNodeBox);
    test("test_select_editor_node_with_null_closes_the_node_actions", test_assertSelectEditorNodeWithNullClosesTheNodeActions);
}

if (import.meta.main) {
    main();
}
