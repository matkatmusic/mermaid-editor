import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { selectDestination } from "../../../tests/inspectorHelpers.ts";

async function assertEditorCommitBarrelReachesApplyDestinationInThePage() {
    // Scenario: the page loads editorCommit.ts and its re-exported functions run.
    const threeBlocksSource = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
    await resetEditorFixture();
    await setEditorSource(threeBlocksSource);
    // click block A, then choose B_C as its destination through the inspector.
    await dispatchNodeClick('B_A');
    await selectDestination('B_C');
    // the source has the new arrow, which proves applyDestination ran.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> B_C'));
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_editor_commit_barrel_reaches_apply_destination_in_the_page', assertEditorCommitBarrelReachesApplyDestinationInThePage);
}

if (import.meta.main) {
    main();
}
