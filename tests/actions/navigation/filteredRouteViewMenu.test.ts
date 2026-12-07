import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForExpression } from '../../cdp.ts';
import { openEditorDrawer, selectEditorNode, setEditorSource } from '../../editor-helpers.ts';
import { KeyName, dispatchMouseClickOnNode, dispatchKeyPress } from '../../real-input.ts';
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender, loadFilteredRouteViewSource } from '../../filtered-route-view-helpers.ts';

enum ViewState {
    All = 'all,none,false,false',
    OnePath = 'onePath,onePath,true,false',
    Downstream = 'downstream,downstream,false,true',
}

async function loadFullDiagram() {
    await loadFilteredRouteViewSource();
    await selectEditorNode(null);
}

// Which of the two view control groups is on screen, and what the menu shows.
async function readViewState() {
    return executeExpression<string>(`[document.getElementById('filteredRouteViewSelect').value, filteredRouteView?.kind ?? 'none', !document.getElementById('filteredRouteViewControls').hidden, !document.getElementById('downstreamViewControls').hidden].join()`);
}

function removeLinesContaining(source: string, text: string): string {
    const keptLines: string[] = [];
    for (const line of source.split('\n')) {
        const hasText = line.includes(text);
        if (!hasText)
            keptLines.push(line);
    }
    return keptLines.join('\n');
}

async function assertViewMenuHasThe3ChoicesInOrder() {
    // Check: the menu lists the exact texts in the exact order.
    const texts = await executeExpression<string>(`[...document.getElementById('filteredRouteViewSelect').options].map((option) => option.text).join('|')`);
    assert.equal(texts, 'All paths (full diagram)|Downstream Only from clicked|One Path at a time (< > to cycle)');
}

async function assertChoosingDownstreamOpensTheDownstreamView() {
    // Action: choose the downstream view.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    // Check: the downstream view and its controls are on.
    assert.equal(await readViewState(), ViewState.Downstream);
}

async function assertChoosingOnePathOpensTheOnePathView() {
    // Action: choose the one path view.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // Check: the one path view and its controls are on.
    assert.equal(await readViewState(), ViewState.OnePath);
}

async function assertChoosingAllPathsClosesTheView() {
    // Action: open a view, then choose all paths.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await selectFilteredRouteView(FilteredRouteViewChoice.All);
    // Check: no view is on.
    assert.equal(await readViewState(), ViewState.All);
}

async function assertChoosingDownstreamFromOnePathOpensTheDownstreamView() {
    // Action: open the one path view, then choose the downstream view.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    // Check: only the downstream view is on, and the source text accepts typing again.
    assert.equal(await readViewState(), ViewState.Downstream);
    assert.equal(await executeExpression('codeBox.readOnly'), false);
}

async function assertChoosingOnePathFromDownstreamOpensTheOnePathView() {
    // Action: open the downstream view, then choose the one path view.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // Check: only the one path view is on.
    assert.equal(await readViewState(), ViewState.OnePath);
}

async function assertViewMenuShowsAllPathsAfterTheProgramClosesTheView() {
    // Action: filter the downstream view on a block.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await dispatchMouseClickOnNode('B_YES');
    await waitForExpression("filteredRouteView.clickedIds.includes('B_YES')");
    // Action: take that block out of the diagram text.
    await setEditorSource(removeLinesContaining(getFilteredRouteViewSource(), 'B_YES'));
    // Check: the program closed the view, and the menu shows all paths.
    assert.equal(await readViewState(), ViewState.All);
}

async function assertViewMenuIsDisabledWhileFunctionsOnlyIsOn() {
    await loadFullDiagram();
    // Action: turn functions only on, read the menu, then turn it off for the later tests.
    await executeExpression(`document.getElementById('viewOptionsMenu').open = true`);
    await dispatchMouseClickAndWaitForRender('#functionsOnlyToggle');
    const isDisabled = await executeExpression(`document.getElementById('filteredRouteViewSelect').disabled`);
    await dispatchMouseClickAndWaitForRender('#functionsOnlyToggle');
    await executeExpression(`document.getElementById('viewOptionsMenu').open = false`);
    // Check: the menu was disabled.
    assert.equal(isDisabled, true);
}

async function assertViewMenuGivesUpTheFocusSoTheAngleBracketKeyWorksAtOnce() {
    // Action: choose the one path view.
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // Check: the menu does not have the focus.
    assert.notEqual(await executeExpression('document.activeElement.id'), 'filteredRouteViewSelect');
    // Action: press the > key with no click before it.
    await dispatchKeyPress(KeyName.GreaterThan);
    // Check: the key moves to the decision.
    await waitForExpression("selectedEditorNodeId === 'Q_ASK'");
}

function registerFilteredRouteViewMenuSuite() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_view_menu_has_the_3_choices_in_order', assertViewMenuHasThe3ChoicesInOrder);
    test('test_choosing_downstream_opens_the_downstream_view', assertChoosingDownstreamOpensTheDownstreamView);
    test('test_choosing_one_path_opens_the_one_path_view', assertChoosingOnePathOpensTheOnePathView);
    test('test_choosing_all_paths_closes_the_view', assertChoosingAllPathsClosesTheView);
    test('test_choosing_downstream_from_one_path_opens_the_downstream_view', assertChoosingDownstreamFromOnePathOpensTheDownstreamView);
    test('test_choosing_one_path_from_downstream_opens_the_one_path_view', assertChoosingOnePathFromDownstreamOpensTheOnePathView);
    test('test_view_menu_shows_all_paths_after_the_program_closes_the_view', assertViewMenuShowsAllPathsAfterTheProgramClosesTheView);
    test('test_view_menu_is_disabled_while_functions_only_is_on', assertViewMenuIsDisabledWhileFunctionsOnlyIsOn);
    test('test_view_menu_gives_up_the_focus_so_the_angle_bracket_key_works_at_once', assertViewMenuGivesUpTheFocusSoTheAngleBracketKeyWorksAtOnce);
}

describe('filtered_route_view_menu', registerFilteredRouteViewMenuSuite);
