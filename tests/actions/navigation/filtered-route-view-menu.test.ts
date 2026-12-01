import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForExpression } from '../../cdp.ts';
import { openEditorDrawer, selectEditorNode, setEditorSource } from '../../editor-helpers.ts';
import { KeyName, clickNodeWithMouse, pressKey } from '../../real-input.ts';
import { FILTERED_ROUTE_VIEW_SOURCE, FilteredRouteViewChoice, chooseFilteredRouteView, clickButtonWithMouse, loadFilteredRouteViewSource } from '../../filtered-route-view-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

async function loadFullDiagram() {
    await loadFilteredRouteViewSource();
    await selectEditorNode(null);
}

// Which of the two view control groups is on screen, and what the menu shows.
async function readViewState() {
    return executeExpression<string>(`[document.getElementById('filteredRouteViewSelect').value, filteredRouteView?.kind ?? 'none', !document.getElementById('filteredRouteViewControls').hidden, !document.getElementById('downstreamViewControls').hidden].join()`);
}

const ALL_STATE = 'all,none,false,false';
const ONE_PATH_STATE = 'onePath,onePath,true,false';
const DOWNSTREAM_STATE = 'downstream,downstream,false,true';

test('test_view_menu_has_the_3_choices_in_order', async () => {
    // Check: the menu lists the exact texts in the exact order.
    const texts = await executeExpression<string>(`[...document.getElementById('filteredRouteViewSelect').options].map((option) => option.text).join('|')`);
    assert.equal(texts, 'All paths (full diagram)|Downstream Only from clicked|One Path at a time (< > to cycle)');
});

test('test_choosing_downstream_opens_the_downstream_view', async () => {
    // Action: choose the downstream view.
    await loadFullDiagram();
    await chooseFilteredRouteView(FilteredRouteViewChoice.Downstream);
    // Check: the downstream view and its controls are on.
    assert.equal(await readViewState(), DOWNSTREAM_STATE);
});

test('test_choosing_one_path_opens_the_one_path_view', async () => {
    // Action: choose the one path view.
    await loadFullDiagram();
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // Check: the one path view and its controls are on.
    assert.equal(await readViewState(), ONE_PATH_STATE);
});

test('test_choosing_all_paths_closes_the_view', async () => {
    // Action: open a view, then choose all paths.
    await loadFullDiagram();
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await chooseFilteredRouteView(FilteredRouteViewChoice.All);
    // Check: no view is on.
    assert.equal(await readViewState(), ALL_STATE);
});

test('test_choosing_downstream_from_one_path_opens_the_downstream_view', async () => {
    // Action: open the one path view, then choose the downstream view.
    await loadFullDiagram();
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await chooseFilteredRouteView(FilteredRouteViewChoice.Downstream);
    // Check: only the downstream view is on, and the source text accepts typing again.
    assert.equal(await readViewState(), DOWNSTREAM_STATE);
    assert.equal(await executeExpression('codeBox.readOnly'), false);
});

test('test_choosing_one_path_from_downstream_opens_the_one_path_view', async () => {
    // Action: open the downstream view, then choose the one path view.
    await loadFullDiagram();
    await chooseFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // Check: only the one path view is on.
    assert.equal(await readViewState(), ONE_PATH_STATE);
});

test('test_view_menu_shows_all_paths_after_the_program_closes_the_view', async () => {
    // Action: filter the downstream view on a block.
    await loadFullDiagram();
    await chooseFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await clickNodeWithMouse('B_YES');
    await waitForExpression("filteredRouteView.clickedIds.includes('B_YES')");
    // Action: take that block out of the diagram text.
    await setEditorSource(FILTERED_ROUTE_VIEW_SOURCE.split('\n').filter((line) => !line.includes('B_YES')).join('\n'));
    // Check: the program closed the view, and the menu shows all paths.
    assert.equal(await readViewState(), ALL_STATE);
});

test('test_view_menu_is_disabled_while_functions_only_is_on', async () => {
    await loadFullDiagram();
    // Action: turn functions only on, read the menu, then turn it off for the later tests.
    await executeExpression(`document.getElementById('viewOptionsMenu').open = true`);
    await clickButtonWithMouse('#functionsOnlyToggle');
    const isDisabled = await executeExpression(`document.getElementById('filteredRouteViewSelect').disabled`);
    await clickButtonWithMouse('#functionsOnlyToggle');
    await executeExpression(`document.getElementById('viewOptionsMenu').open = false`);
    // Check: the menu was disabled.
    assert.equal(isDisabled, true);
});

test('test_view_menu_gives_up_the_focus_so_the_angle_bracket_key_works_at_once', async () => {
    // Action: choose the one path view.
    await loadFullDiagram();
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // Check: the menu does not have the focus.
    assert.notEqual(await executeExpression('document.activeElement.id'), 'filteredRouteViewSelect');
    // Action: press the > key with no click before it.
    await pressKey(KeyName.GreaterThan);
    // Check: the key moves to the decision.
    await waitForExpression("selectedEditorNodeId === 'Q_ASK'");
});
