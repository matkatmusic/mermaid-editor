import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { triggerInspectorAction } from "../../../tests/inspectorHelpers.ts";

function getThreeBlocksSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  B_MIDDLE["Middle"]\n  B_END["End"]\n  B_START --> B_MIDDLE\n  B_MIDDLE --> B_END';
}

async function assertRemoveActionConnectsTheParentToTheChildAndDeletesTheBlock() {
    // Scenario: the remove action deletes a middle block and joins its parent to its child.
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    // click the middle block, then click the remove action.
    await dispatchNodeClick('B_MIDDLE');
    await triggerInspectorAction('remove');
    // the source no longer has the middle block, and the first block links to the last block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(!source.includes('B_MIDDLE'));
    assert.ok(source.includes('B_START --> B_END'));
}

async function assertRemoveDisconnectChildActionDeletesTheBlockAndLeavesTheChildUnlinked() {
    // Scenario: the remove-disconnect-child action deletes a middle block and does not join its parent to its child.
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    // click the middle block, then click the remove-disconnect-child action.
    await dispatchNodeClick('B_MIDDLE');
    await triggerInspectorAction('remove-disconnect-child');
    // the source no longer has the middle block, and the first block does not link to the last block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(!source.includes('B_MIDDLE'));
    assert.ok(!source.includes('B_START --> B_END'));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_remove_action_connects_the_parent_to_the_child_and_deletes_the_block', assertRemoveActionConnectsTheParentToTheChildAndDeletesTheBlock);
    test('test_remove_disconnect_child_action_deletes_the_block_and_leaves_the_child_unlinked', assertRemoveDisconnectChildActionDeletesTheBlockAndLeavesTheChildUnlinked);
}

if (import.meta.main) {
    main();
}
