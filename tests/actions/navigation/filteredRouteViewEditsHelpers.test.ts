import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { getYesNodeIds, assertShownOnFirstPath, readPathLabel, readSelectedId, selectBlock, setEditorSourceAndSelectOnePathView } from './filteredRouteViewEditsHelpers.ts';

async function assertTurnViewOnShowsTheFirstPath() {
    await setEditorSourceAndSelectOnePathView();
    assert.equal(await readPathLabel(), 'Path 0x00');
}

async function assertSelectBlockMakesThatBlockTheSelectedBlock() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    assert.equal(await readSelectedId(), 'B_YES');
}

async function assertShownOnFirstPathAcceptsTheYesPathBlocks() {
    await setEditorSourceAndSelectOnePathView();
    await assertShownOnFirstPath(getYesNodeIds());
}

function registerFilteredRouteViewEditsHelpersSuite() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_turn_view_on_shows_the_first_path', assertTurnViewOnShowsTheFirstPath);
    test('test_select_block_makes_that_block_the_selected_block', assertSelectBlockMakesThatBlockTheSelectedBlock);
    test('test_assert_shown_on_first_path_accepts_the_yes_path_blocks', assertShownOnFirstPathAcceptsTheYesPathBlocks);
}

describe('filtered_route_view_edits_helpers', registerFilteredRouteViewEditsHelpersSuite);
