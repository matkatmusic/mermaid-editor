import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getInspectorEventSource() {
    return 'flowchart TD\n  B_A["Alpha"]\n  Q_D{"Pick?"}\n  B_A --> Q_D';
}

async function assertInspectorEventHandlersAreRegisteredWhenTheEditorLoads() {
    // Scenario: loading the editor registers the inspector event handlers.  Steps: a block is selected.
    await resetEditorFixture();
    await setEditorSource(getInspectorEventSource());
    await dispatchNodeClick('B_A');
    await executeExpression('window.editorActionPromise');
    // Escape is pressed on the page.
    await executeExpression("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))");
    // no block is selected.
    const selectedId = await executeExpression<string | null>('state.selectedEditorNodeId');
    assert.equal(selectedId, null);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_inspector_event_handlers_are_registered_when_the_editor_loads', assertInspectorEventHandlersAreRegisteredWhenTheEditorLoads);
}

if (import.meta.main) {
    main();
}
