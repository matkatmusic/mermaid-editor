import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { openEditorDrawer } from '../../../tests/editor-helpers.ts';
import { executeAndWaitForRender, executeExpression } from '../../../tests/cdp.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, readShownNodeIds } from '../../../tests/filtered-route-view-helpers.ts';
import { ALL_NODE_IDS, YES_NODE_IDS, loadFullDiagram, loadFullDiagramAndSelectDownstreamView } from '../../../tests/actions/navigation/filtered-route-view-downstream-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

test('test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen', async () => {
    // Scenario: with no filtered route view, the main view draws every block.
    await loadFullDiagram();
    assert.deepEqual(await readShownNodeIds(), ALL_NODE_IDS);
});

test('test_buildMainViewSource_draws_every_block_in_a_downstream_view_before_any_click', async () => {
    // Scenario: the downstream view with no click draws every block.
    await loadFullDiagramAndSelectDownstreamView();
    assert.deepEqual(await readShownNodeIds(), ALL_NODE_IDS);
});

test('test_buildMainViewSource_draws_only_the_clicked_route_in_a_downstream_view', async () => {
    // Scenario: a click on the Yes block narrows the downstream view to the route through that block.
    await loadFullDiagramAndSelectDownstreamView();
    await executeAndWaitForRender(() => executeExpression("filteredRouteView.clickedIds = ['B_YES']; render()"));
    assert.deepEqual(await readShownNodeIds(), YES_NODE_IDS);
});

test('test_buildMainViewSource_draws_one_path_in_the_one_path_view', async () => {
    // Scenario: the one path view draws the blocks of its first path only.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    const shownNodeIds = await readShownNodeIds();
    assert.equal(shownNodeIds.length, YES_NODE_IDS.length);
});
