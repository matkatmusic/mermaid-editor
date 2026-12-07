import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browserHarness.ts';
import { openEditorDrawer } from '../../../tests/editorHelpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, readShownNodeIds } from '../../../tests/filteredRouteViewHelpers.ts';
import { getAllNodeIds, getYesNodeIds, loadFullDiagram } from '../../../tests/actions/navigation/filteredRouteViewDownstreamHelpers.ts';

async function test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen() {
    // Scenario: with no filtered route view, the main view draws every block.
    await loadFullDiagram();
    assert.deepEqual(await readShownNodeIds(), getAllNodeIds());
}

async function test_buildMainViewSource_draws_one_path_in_the_one_path_view() {
    // Scenario: the one path view draws the blocks of its first path only.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    const shownNodeIds = await readShownNodeIds();
    assert.equal(shownNodeIds.length, getYesNodeIds().length);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen', test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen);
    test('test_buildMainViewSource_draws_one_path_in_the_one_path_view', test_buildMainViewSource_draws_one_path_in_the_one_path_view);
}

if (import.meta.main) {
    main();
}
