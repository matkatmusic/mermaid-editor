import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browserHarness.ts';
import { openEditorDrawer, setEditorSource } from '../../../tests/editorHelpers.ts';
import { executeExpression } from '../../../tests/cdp.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, readShownNodeIds, dispatchMouseClickAndWaitForRender } from '../../../tests/filteredRouteViewHelpers.ts';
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

async function test_buildMainViewSource_draws_only_function_blocks_when_functions_only_is_on() {
    // Scenario: with "Functions only" on and no view, the main view drops a block that is no function.
    await loadFullDiagram();
    await setEditorSource('flowchart TD\n  B_MAIN["main()"]\n  B_SETUP["prepare data"]\n  B_MAIN --> B_SETUP');
    await executeExpression("document.getElementById('viewOptionsMenu').open = true");
    await dispatchMouseClickAndWaitForRender('#functionsOnlyToggle');
    const shownNodeIds = await readShownNodeIds();
    // Turn the toggle off, so later tests see the whole file.
    await dispatchMouseClickAndWaitForRender('#functionsOnlyToggle');
    assert.deepEqual(shownNodeIds, ['B_MAIN']);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen', test_buildMainViewSource_draws_the_whole_file_when_no_view_is_chosen);
    test('test_buildMainViewSource_draws_one_path_in_the_one_path_view', test_buildMainViewSource_draws_one_path_in_the_one_path_view);
    test('test_buildMainViewSource_draws_only_function_blocks_when_functions_only_is_on', test_buildMainViewSource_draws_only_function_blocks_when_functions_only_is_on);
}

if (import.meta.main) {
    main();
}
