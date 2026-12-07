import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView } from '../../filtered-route-view-helpers.ts';
import { loadFilteredRouteViewSource, readErrorLog, readShownEdgeIds, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { getFirstPathNodeIds, getHiddenDetailSource, readProperty, readText, enableOnePathViewForSource } from './filteredRouteViewOnePathHelpers.ts';

async function assertOnePathToggleDrawsOnlyTheBlocksOfTheFirstPath() {
    await enableOnePathViewForSource();
    assert.deepEqual(await readShownNodeIds(), getFirstPathNodeIds());
    assert.equal(await readErrorLog(), '');
}

async function assertOnePathToggleDrawsOnlyTheArrowsOfTheFirstPath() {
    await enableOnePathViewForSource();
    assert.deepEqual(await readShownEdgeIds(), ['L_B_START_Q_ASK_0', 'L_B_YES_B_END_0', 'L_Q_ASK_Q_CHOICE_ASK_YES_0', 'L_Q_CHOICE_ASK_YES_B_YES_0']);
    assert.equal(await readErrorLog(), '');
}

async function assertOnePathViewLeavesTheSourceUnchanged() {
    await loadFilteredRouteViewSource(getHiddenDetailSource());
    const before = await executeExpression('codeBox.value');
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    assert.equal(await executeExpression('codeBox.value'), before);
    assert.equal(await readErrorLog(), '');
}

async function assertPathLabelReadsAllZeros() {
    await enableOnePathViewForSource();
    assert.equal(await readText('viewPathLabel'), 'Path 0x00');
}

async function assertPathControlsAreHiddenWhenNoViewIsOn() {
    await loadFilteredRouteViewSource();
    assert.equal(await executeExpression("document.getElementById('filteredRouteViewControls').getClientRects().length"), 0);
}

async function assertFunctionsOnlyIsDisabledWhileAViewIsOn() {
    await enableOnePathViewForSource();
    assert.equal(await readProperty('functionsOnlyToggle', 'disabled'), true);
}

function registerOnePathTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_one_path_toggle_draws_only_the_blocks_of_the_first_path', assertOnePathToggleDrawsOnlyTheBlocksOfTheFirstPath);
    test('test_one_path_toggle_draws_only_the_arrows_of_the_first_path', assertOnePathToggleDrawsOnlyTheArrowsOfTheFirstPath);
    test('test_one_path_view_leaves_the_source_unchanged', assertOnePathViewLeavesTheSourceUnchanged);
    test('test_path_label_reads_all_zeros', assertPathLabelReadsAllZeros);
    test('test_path_controls_are_hidden_when_no_view_is_on', assertPathControlsAreHiddenWhenNoViewIsOn);
    test('test_functions_only_is_disabled_while_a_view_is_on', assertFunctionsOnlyIsDisabledWhileAViewIsOn);
}

describe('filtered route view one path', registerOnePathTests);
