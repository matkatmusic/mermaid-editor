import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { YES_NODE_IDS, assertShownOnFirstPath, readPathLabel, readSelectedId, selectBlock, setEditorSourceAndSelectOnePathView } from './filtered-route-view-edits-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

test('test_turn_view_on_shows_the_first_path', async () => {
    await setEditorSourceAndSelectOnePathView();
    assert.equal(await readPathLabel(), 'Path 0x00');
});

test('test_select_block_makes_that_block_the_selected_block', async () => {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    assert.equal(await readSelectedId(), 'B_YES');
});

test('test_assert_shown_on_first_path_accepts_the_yes_path_blocks', async () => {
    await setEditorSourceAndSelectOnePathView();
    await assertShownOnFirstPath(YES_NODE_IDS);
});
