import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { openEditorDrawer } from '../../../tests/editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, readShownNodeIds } from '../../../tests/filtered-route-view-helpers.ts';
import { ALL_NODE_IDS, YES_NODE_IDS, loadFullDiagram } from '../../../tests/actions/navigation/filtered-route-view-downstream-helpers.ts';

async function test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen() {
    // Scenario: with no filtered route view, the main view draws every block.
    await loadFullDiagram();
    assert.deepEqual(await readShownNodeIds(), ALL_NODE_IDS);
}

async function test_buildMainViewSource_draws_one_path_in_the_one_path_view() {
    // Scenario: the one path view draws the blocks of its first path only.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    const shownNodeIds = await readShownNodeIds();
    assert.equal(shownNodeIds.length, YES_NODE_IDS.length);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen', test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen);
    test('test_buildMainViewSource_draws_one_path_in_the_one_path_view', test_buildMainViewSource_draws_one_path_in_the_one_path_view);
}

if (import.meta.main) {
    main();
}
