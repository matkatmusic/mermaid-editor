import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";

async function resetLoadedPhonePath() {
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

async function triggerFirstPhoneChoiceClick() {
    await executeExpression(
        "document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))"
    );
    await waitForRender();
}

async function triggerPhoneUndoClick() {
    await executeExpression("document.querySelector('#phoneTopBar [data-undo]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
}

registerBrowserHooks(import.meta.url, resetLoadedPhonePath);

test("test_clicking_a_phone_choice_adds_it_to_the_phone_path", async () => {
    // Scenario: a click on a phone choice button puts that choice at the end of the phone path.  click the first choice button in the phone view.
    await triggerFirstPhoneChoiceClick();
    // the phone path holds exactly that choice.
    assert.deepEqual(await executeExpression("phonePath.slice()"), ["Q_CHOICE_THEM_DONE_SPEAKING_Y"]);
});

test("test_clicking_undo_removes_the_last_choice_from_the_phone_path", async () => {
    // Scenario: a click on the undo button takes the last choice off the phone path.  click a choice, then click undo. The test before this one left its choice in the path.
    await resetLoadedPhonePath();
    await triggerFirstPhoneChoiceClick();
    await triggerPhoneUndoClick();
    // the phone path is empty again.
    assert.deepEqual(await executeExpression("phonePath.slice()"), []);
});
