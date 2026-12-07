import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browserHarness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editorHelpers.ts';
import { readShownNodeIds } from '../../filteredRouteViewHelpers.ts';
import { Modifier, dispatchMouseClickOnNode } from '../../realInput.ts';
import { getAllNodeIds, getNoNodeIds, getYesNodeIds, assertShown, dispatchMouseClickOnFilterNode, loadFullDiagram, readJson, readTogglePressed, loadFullDiagramAndSelectDownstreamView } from './filteredRouteViewDownstreamHelpers.ts';

async function assertBlockClickWithTheDownstreamToggleOffOnlySelectsTheBlock() {
    await loadFullDiagram();
    await dispatchMouseClickOnFilterNode('B_YES');
    await assertShown(getAllNodeIds());
    assert.equal(await executeExpression('selectedEditorNodeId'), 'B_YES');
}

async function assertDownstreamToggleAloneDrawsTheFullDiagram() {
    await loadFullDiagramAndSelectDownstreamView();
    assert.equal(await readTogglePressed(), 'true');
    await assertShown(getAllNodeIds());
}

async function assertFirstClickDrawsTheRouteFromStartAndAllLaterBlocks() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await assertShown(getYesNodeIds());
}

async function assertDownstreamViewLeavesOutTheOtherBranchBeforeTheClickedBlock() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    const shownIds = await readShownNodeIds();
    assert.ok(!shownIds.includes('B_NO'));
    assert.ok(!shownIds.includes('Q_CHOICE_ASK_NO'));
}

async function assertDownstreamViewDrawsEveryBranchAfterADecision() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await assertShown(getAllNodeIds());
}

async function assertDeeperClickNarrowsTheView() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await dispatchMouseClickOnFilterNode('B_NO');
    await assertShown(getNoNodeIds());
}

async function assertClickOnARouteBlockWidensTheViewToThatBlock() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await assertShown(getAllNodeIds());
}

async function assertDownstreamViewShowsNoPathButtons() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    assert.equal(await executeExpression("document.getElementById('filteredRouteViewControls').hidden"), true);
    // The view menu replaced the rule "one view disables the button of the other view".
    // assert.equal(await isDisabled('#onePathViewBtn'), true);
}

async function assertFilterClickSelectsTheBlock() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    assert.equal(await executeExpression('selectedEditorNodeId'), 'B_YES');
}

async function assertCommandClickSelectsTheBlockAndDoesNotFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    await executeExpression('selectEditorNode(null)');
    await dispatchMouseClickOnNode('B_YES', Modifier.Meta);
    // await waitMilliseconds(600);
    assert.deepEqual(await readJson('filteredRouteView.clickedIds'), []);
    await assertShown(getAllNodeIds());
    assert.equal(await executeExpression("document.querySelectorAll('#diagram .editor-selected').length"), 1);
}

function registerFilteredRouteViewDownstreamClicksSuite() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_block_click_with_the_downstream_toggle_off_only_selects_the_block', assertBlockClickWithTheDownstreamToggleOffOnlySelectsTheBlock);
    test('test_downstream_toggle_alone_draws_the_full_diagram', assertDownstreamToggleAloneDrawsTheFullDiagram);
    test('test_first_click_draws_the_route_from_start_and_all_later_blocks', assertFirstClickDrawsTheRouteFromStartAndAllLaterBlocks);
    test('test_downstream_view_leaves_out_the_other_branch_before_the_clicked_block', assertDownstreamViewLeavesOutTheOtherBranchBeforeTheClickedBlock);
    test('test_downstream_view_draws_every_branch_after_a_decision', assertDownstreamViewDrawsEveryBranchAfterADecision);
    test('test_deeper_click_narrows_the_view', assertDeeperClickNarrowsTheView);
    test('test_click_on_a_route_block_widens_the_view_to_that_block', assertClickOnARouteBlockWidensTheViewToThatBlock);
    test('test_downstream_view_shows_no_path_buttons', assertDownstreamViewShowsNoPathButtons);
    test('test_filter_click_selects_the_block', assertFilterClickSelectsTheBlock);
    test('test_command_click_selects_the_block_and_does_not_filter', assertCommandClickSelectsTheBlockAndDoesNotFilter);
}

describe('filtered_route_view_downstream_clicks', registerFilteredRouteViewDownstreamClicksSuite);
