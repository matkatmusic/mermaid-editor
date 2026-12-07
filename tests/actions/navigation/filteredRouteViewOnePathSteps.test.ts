import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { getFirstPathNodeIds, getLoopSource, getSecondPathNodeIds, readProperty, readText, replaceSourceAndRender, enableOnePathViewForSource } from './filteredRouteViewOnePathHelpers.ts';

async function assertNextPathButtonDrawsTheSecondPath() {
    await enableOnePathViewForSource();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.deepEqual(await readShownNodeIds(), getSecondPathNodeIds());
    assert.equal(await readErrorLog(), '');
}

async function assertPreviousPathButtonDrawsThePathBefore() {
    await enableOnePathViewForSource();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await dispatchMouseClickAndWaitForRender('#previousViewPathBtn');
    assert.deepEqual(await readShownNodeIds(), getFirstPathNodeIds());
    assert.equal(await readErrorLog(), '');
}

async function assertPathLabelCountsUpWithNoTotal() {
    await enableOnePathViewForSource();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await readText('viewPathLabel'), 'Path 0x01');
}

async function readChoiceOrderOfShownPath(): Promise<string> {
    const pathIds: string[] = await executeExpression<string>('JSON.stringify(filteredRouteView.pathIds)').then(JSON.parse);
    const choiceIds: string[] = [];
    for (const id of pathIds) {
        const isChoiceId = id.startsWith('Q_CHOICE');
        if (isChoiceId)
            choiceIds.push(id);
    }
    return choiceIds.join(' ');
}

async function assertPathButtonsReachBothOrdersOfALoopWithTheSameBlocks() {
    await enableOnePathViewForSource(getLoopSource());
    const choiceOrders: string[] = [];
    for (let pathNumber = 1; pathNumber <= 3; pathNumber++) {
        choiceOrders.push(await readChoiceOrderOfShownPath());
        assert.equal(await readErrorLog(), '');
        if (pathNumber < 3)
            await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    }
    assert.ok(choiceOrders.includes('Q_CHOICE_LOOP_A Q_CHOICE_LOOP_B Q_CHOICE_LOOP_EXIT'));
    assert.ok(choiceOrders.includes('Q_CHOICE_LOOP_B Q_CHOICE_LOOP_A Q_CHOICE_LOOP_EXIT'));
}

async function assertPreviousPathButtonIsDisabledOnPath1() {
    await enableOnePathViewForSource();
    assert.equal(await readProperty('previousViewPathBtn', 'disabled'), true);
}

async function assertNextPathButtonIsDisabledOnTheLastPath() {
    await enableOnePathViewForSource();
    assert.equal(await readProperty('nextViewPathBtn', 'disabled'), false);
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await readProperty('nextViewPathBtn', 'disabled'), true);
}

async function assertEditInAViewKeepsThePathNumber() {
    await enableOnePathViewForSource();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await replaceSourceAndRender('"No block"', '"Changed block"');
    assert.equal(await readText('viewPathLabel'), 'Path 0x01');
    assert.deepEqual(await readShownNodeIds(), getSecondPathNodeIds());
    assert.equal(await readErrorLog(), '');
}

async function assertViewResetsADigitThatNoLongerNamesAChoice() {
    await enableOnePathViewForSource();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await replaceSourceAndRender('  Q_ASK --> Q_CHOICE_ASK_NO\n  Q_CHOICE_ASK_YES --> B_YES\n  Q_CHOICE_ASK_NO --> B_NO\n', '  Q_CHOICE_ASK_YES --> B_YES\n');
    await replaceSourceAndRender('  B_NO --> B_END', '');
    assert.equal(await readText('viewPathLabel'), 'Path 0x00');
    assert.equal(await readErrorLog(), '');
}

async function assertNextPathClearsASelectionTheNewPathDoesNotDraw() {
    await enableOnePathViewForSource();
    await executeExpression("selectEditorNode('B_YES')");
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await executeExpression('selectedEditorNodeId'), null);
    assert.equal(await readProperty('nodeInspector', 'hidden'), true);
}

async function assertNextPathKeepsASelectionTheNewPathDraws() {
    await enableOnePathViewForSource();
    await executeExpression("selectEditorNode('B_END')");
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await executeExpression('selectedEditorNodeId'), 'B_END');
}

function registerOnePathStepsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_next_path_button_draws_the_second_path', assertNextPathButtonDrawsTheSecondPath);
    test('test_previous_path_button_draws_the_path_before', assertPreviousPathButtonDrawsThePathBefore);
    test('test_path_label_counts_up_with_no_total', assertPathLabelCountsUpWithNoTotal);
    test('test_path_buttons_reach_both_orders_of_a_loop_with_the_same_blocks', assertPathButtonsReachBothOrdersOfALoopWithTheSameBlocks);
    test('test_previous_path_button_is_disabled_on_path_1', assertPreviousPathButtonIsDisabledOnPath1);
    test('test_next_path_button_is_disabled_on_the_last_path', assertNextPathButtonIsDisabledOnTheLastPath);
    test('test_edit_in_a_view_keeps_the_path_number', assertEditInAViewKeepsThePathNumber);
    test('test_view_resets_a_digit_that_no_longer_names_a_choice', assertViewResetsADigitThatNoLongerNamesAChoice);
    test('test_next_path_clears_a_selection_that_the_new_path_does_not_draw', assertNextPathClearsASelectionTheNewPathDoesNotDraw);
    test('test_next_path_keeps_a_selection_that_the_new_path_draws', assertNextPathKeepsASelectionTheNewPathDraws);
}

describe('one path steps', registerOnePathStepsTests);
