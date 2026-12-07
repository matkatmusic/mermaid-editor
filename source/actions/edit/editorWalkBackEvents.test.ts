import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getWalkBackSource() {
    return 'flowchart TD\n  B_A["Alpha"]\n  Q_D{"Pick?"}\n  B_A --> Q_D';
}

async function selectNodeInSource(id: string) {
    await resetEditorFixture();
    await setEditorSource(getWalkBackSource());
    await waitForRender();
    await dispatchNodeClick(id);
    await executeExpression('window.editorActionPromise');
}

async function assertWalkBackButtonSelectsTheOnlyParent() {
    // Scenario: the Walk back button selects the only parent.
    // Steps: a block with one parent is selected.
    await selectNodeInSource('Q_D');
    // the Walk back button is clicked.
    await executeExpression("document.getElementById('walkBackBtn').click()");
    // the parent block is selected.
    const selectedId = await executeExpression<string | null>('state.selectedEditorNodeId');
    assert.equal(selectedId, 'B_A');
}

async function assertWalkBackChoiceClickSelectsTheChosenParent() {
    // Scenario: clicking a parent in the Walk back dialog selects it.
    // The dialog then closes.  Steps: a block is selected.
    await selectNodeInSource('Q_D');
    // the Walk back dialog holds a button for the parent B_A and is open.
    await executeExpression("(() => { const choices = document.getElementById('walkBackChoices'); choices.innerHTML = '<button type=\"button\" data-node-id=\"B_A\"></button>'; document.getElementById('walkBackDialog').showModal(); })()");
    // the button for B_A is clicked.
    await executeExpression("document.querySelector('#walkBackChoices button').click()");
    // the dialog is closed and B_A is selected.
    const isDialogOpen = await executeExpression<boolean>("document.getElementById('walkBackDialog').open");
    assert.equal(isDialogOpen, false);
    const selectedId = await executeExpression<string | null>('state.selectedEditorNodeId');
    assert.equal(selectedId, 'B_A');
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_walk_back_button_selects_the_only_parent', assertWalkBackButtonSelectsTheOnlyParent);
    test('test_walk_back_choice_click_selects_the_chosen_parent', assertWalkBackChoiceClickSelectsTheChosenParent);
}

if (import.meta.main) {
    main();
}
