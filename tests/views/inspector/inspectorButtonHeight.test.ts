import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";



// Retired by task 153: the user asked for picture buttons that are 44px tall.

async function measureShownButtons(): Promise<string[]> {
    const json = await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeInspectorButtonsRow button')]
        .filter((button) => button.getClientRects().length > 0)
        .map((button) => button.getBoundingClientRect().width + ' x ' + button.getBoundingClientRect().height))`);
    return JSON.parse(json) as string[];
}


async function assertNoPictureButtonShowsDuringRemovalPreview() {
    // Step: Remove on a decision block opens the removal preview.
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    await triggerInspectorAction("remove");
    assert.deepEqual(await measureShownButtons(), []);
}

function registerInspectorButtonHeightTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_no_picture_button_shows_during_the_removal_preview", assertNoPictureButtonShowsDuringRemovalPreview);
}

describe("inspector button height", registerInspectorButtonHeightTests);
