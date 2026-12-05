import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { FILTERED_ROUTE_VIEW_SOURCE } from '../../filtered-route-view-helpers.ts';
import { isActionDisabled, isSourceReadOnly, loadFullDiagram, readNotice, readSource, selectBlock, enableOnePathView } from './filtered-route-view-edit-rules-helpers.ts';

async function assertLoadFullDiagramPutsTheFullSourceInTheEditor() {
    await loadFullDiagram();
    assert.equal(await readSource(), FILTERED_ROUTE_VIEW_SOURCE);
    assert.equal(await isSourceReadOnly(), false);
}

async function assertTurnViewOnMakesTheSourceReadOnly() {
    await enableOnePathView();
    assert.equal(await isSourceReadOnly(), true);
}

async function assertSelectBlockEnablesTheRemoveButtonOfABlock() {
    await loadFullDiagram();
    await selectBlock('B_YES');
    assert.equal(await isActionDisabled('remove'), false);
}

async function assertReadNoticeIsEmptyWhenNoNoticeShows() {
    await loadFullDiagram();
    assert.equal(await readNotice(), '');
}

function registerFilteredRouteViewEditRulesHelpersTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_load_full_diagram_puts_the_full_source_in_the_editor', assertLoadFullDiagramPutsTheFullSourceInTheEditor);
    test('test_turn_view_on_makes_the_source_read_only', assertTurnViewOnMakesTheSourceReadOnly);
    test('test_select_block_enables_the_remove_button_of_a_block', assertSelectBlockEnablesTheRemoveButtonOfABlock);
    test('test_read_notice_is_empty_when_no_notice_shows', assertReadNoticeIsEmptyWhenNoNoticeShows);
}

describe('filtered route view edit rules helpers', registerFilteredRouteViewEditRulesHelpersTests);
