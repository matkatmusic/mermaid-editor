import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browserHarness.ts';
import { openEditorDrawer } from '../../../tests/editorHelpers.ts';
import { executeAndWaitForRender, executeExpression } from '../../../tests/cdp.ts';
import { readShownNodeIds } from '../../../tests/filteredRouteViewHelpers.ts';
import { getAllNodeIds, getYesNodeIds, loadFullDiagramAndSelectDownstreamView } from '../../../tests/actions/navigation/filteredRouteViewDownstreamHelpers.ts';

function executeYesBlockClickExpression() {
    return executeExpression("filteredRouteView.clickedIds = ['B_YES']; render()");
}

async function test_buildMainViewSource_draws_every_block_in_a_downstream_view_before_any_click() {
    // Scenario: the downstream view with no click draws every block.
    await loadFullDiagramAndSelectDownstreamView();
    assert.deepEqual(await readShownNodeIds(), getAllNodeIds());
}

async function test_buildMainViewSource_draws_only_the_clicked_route_in_a_downstream_view() {
    // Scenario: a click on the Yes block narrows the downstream view to the route through that block.
    await loadFullDiagramAndSelectDownstreamView();
    await executeAndWaitForRender(executeYesBlockClickExpression);
    assert.deepEqual(await readShownNodeIds(), getYesNodeIds());
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_buildMainViewSource_draws_every_block_in_a_downstream_view_before_any_click', test_buildMainViewSource_draws_every_block_in_a_downstream_view_before_any_click);
    test('test_buildMainViewSource_draws_only_the_clicked_route_in_a_downstream_view', test_buildMainViewSource_draws_only_the_clicked_route_in_a_downstream_view);
}

if (import.meta.main) {
    main();
}
