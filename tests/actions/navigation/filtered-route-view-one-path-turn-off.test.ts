import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer, resetEditorFixture } from '../../editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView } from '../../filtered-route-view-helpers.ts';
import { FILTERED_ROUTE_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, dispatchClickWithMouse, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { ALL_NODE_IDS, assertViewIsOff, enableOnePathViewForSource } from './filtered-route-view-one-path-helpers.ts';

async function assertAllPathsChoiceClosesTheOnePathView() {
    await enableOnePathViewForSource();
    await selectFilteredRouteView(FilteredRouteViewChoice.All);
    assert.deepEqual(await readShownNodeIds(), ALL_NODE_IDS);
    await assertViewIsOff();
}

async function assertLoadingAnotherDiagramTurnsTheViewOff() {
    await enableOnePathViewForSource();
    await resetEditorFixture();
    await assertViewIsOff();
}

async function assertOpeningAFileTurnsTheViewOff() {
    await enableOnePathViewForSource();
    await executeExpression(`renderOpenedFile('/tmp/path-view-other.mmd', ${JSON.stringify(FILTERED_ROUTE_VIEW_SOURCE)})`);
    await assertViewIsOff();
}

async function assertNewDiagramTurnsTheViewOff() {
    await enableOnePathViewForSource();
    // #newBtn is inside the closed File menu, so open the menu first.
    await dispatchClickWithMouse('#fileMenu summary');
    await dispatchMouseClickAndWaitForRender('#newBtn');
    await assertViewIsOff();
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_all_paths_choice_closes_the_one_path_view', assertAllPathsChoiceClosesTheOnePathView);
    test('test_loading_another_diagram_turns_the_view_off', assertLoadingAnotherDiagramTurnsTheViewOff);
    test('test_opening_a_file_turns_the_view_off', assertOpeningAFileTurnsTheViewOff);
    test('test_new_diagram_turns_the_view_off', assertNewDiagramTurnsTheViewOff);
}

if (import.meta.main) {
    main();
}
