import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test("test_setting_value_makes_the_editor_return_that_text", async () => {
    // Scenario: write text into the editor from code, then read it back.
    await executeExpression("codeBox.value = 'flowchart TD\\n  A --> B'");
    assert.equal(await executeExpression("codeBox.value"), "flowchart TD\n  A --> B");
});

test("test_setting_value_does_not_fire_an_input_event", async () => {
    // Scenario: a write from code is not a user edit, so no input event fires.
    const inputCount = await executeExpression<number>("(() => { let count = 0; codeBox.addEventListener('input', () => count++); codeBox.value = 'flowchart TD\\n  C --> D'; return count; })()");
    assert.equal(inputCount, 0);
});

test("test_a_typed_edit_fires_an_input_event", async () => {
    // Scenario: a change that does not come from the value setter is a user edit, so one input event fires.
    const inputCount = await executeExpression<number>("(() => { let count = 0; codeBox.addEventListener('input', () => count++); codeBox.view.dispatch({ changes: { from: 0, insert: 'x' } }); return count; })()");
    assert.equal(inputCount, 1);
});
