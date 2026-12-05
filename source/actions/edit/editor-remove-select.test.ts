import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeExpression, waitForEditorAction } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../../tests/editor-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

const THREE_BLOCK_CHAIN = 'flowchart TD\n  B_1["One"]\n  B_2["Two"]\n  B_3["Three"]\n  B_1 --> B_2\n  B_2 --> B_3';
const SINGLE_BLOCK = 'flowchart TD\n  B_1["One"]';

async function pressRemoveBlockButton() {
    await executeExpression("document.getElementById('removeBlockBtn').click()");
    await waitForEditorAction();
}

test('test_remove_block_selects_the_parent_block', async () => {
    // Scenario: removing a block selects the block above it.
    await resetEditorFixture();
    await setEditorSource(THREE_BLOCK_CHAIN);
    // select the middle block, then click Remove block.
    await selectEditorNode('B_2');
    await pressRemoveBlockButton();
    // the parent block is selected.
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_1');
});

test('test_remove_only_block_leaves_nothing_selected', async () => {
    // Scenario: a diagram with one block has no neighbor, so nothing is selected after the removal.
    await resetEditorFixture();
    await setEditorSource(SINGLE_BLOCK);
    // select the only block, then click Remove block.
    await selectEditorNode('B_1');
    await pressRemoveBlockButton();
    // no block is selected.
    assert.ok(!(await executeExpression('state.selectedEditorNodeId')));
});
