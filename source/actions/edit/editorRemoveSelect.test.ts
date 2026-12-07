import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browserHarness.ts';
import { executeExpression, waitForEditorAction } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../../tests/editorHelpers.ts';

function getThreeBlockChain() {
    return 'flowchart TD\n  B_1["One"]\n  B_2["Two"]\n  B_3["Three"]\n  B_1 --> B_2\n  B_2 --> B_3';
}

function getSingleBlock() {
    return 'flowchart TD\n  B_1["One"]';
}

async function triggerRemoveBlockButtonClick() {
    await executeExpression("document.getElementById('removeBlockBtn').click()");
    await waitForEditorAction();
}

async function assertRemoveBlockSelectsTheParentBlock() {
    // Scenario: removing a block selects the block above it.
    await resetEditorFixture();
    await setEditorSource(getThreeBlockChain());
    // select the middle block, then click Remove block.
    await selectEditorNode('B_2');
    await triggerRemoveBlockButtonClick();
    // the parent block is selected.
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_1');
}

async function assertRemoveOnlyBlockLeavesNothingSelected() {
    // Scenario: a diagram with one block has no neighbor, so nothing is selected after the removal.
    await resetEditorFixture();
    await setEditorSource(getSingleBlock());
    // select the only block, then click Remove block.
    await selectEditorNode('B_1');
    await triggerRemoveBlockButtonClick();
    // no block is selected.
    assert.ok(!(await executeExpression('state.selectedEditorNodeId')));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_remove_block_selects_the_parent_block', assertRemoveBlockSelectsTheParentBlock);
    test('test_remove_only_block_leaves_nothing_selected', assertRemoveOnlyBlockLeavesNothingSelected);
}

if (import.meta.main) {
    main();
}
