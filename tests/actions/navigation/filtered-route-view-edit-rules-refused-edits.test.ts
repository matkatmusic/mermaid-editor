import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForEditorAction } from '../../cdp.ts';
import { dispatchNodeClick, openEditorDrawer } from '../../editor-helpers.ts';
import { triggerInspectorAction } from '../../inspector-helpers.ts';
import { KeyName, Modifier, dispatchMouseClickOnNode, dispatchKeyPress } from '../../real-input.ts';
import { dispatchClickOnActionMenuItemByText, triggerRightClickOnEmptySpaceWithMouse } from '../../action-menu-helpers.ts';
import { assertDecisionSplicedWithOneChoice, loadFullDiagram, readNotice, readSource, selectBlock, enableOnePathView } from './filtered-route-view-edit-rules-helpers.ts';

async function assertDestinationChangeIsRefusedInAView() {
    await enableOnePathView();
    await selectBlock('B_YES');
    const before = await readSource();
    await executeExpression("(() => { const select = document.getElementById('destinationSelect'); select.value = ''; select.dispatchEvent(new Event('change', { bubbles: true })); })()");
    await waitForEditorAction();
    assert.equal(await readSource(), before);
    assert.equal(await readNotice(), 'Show the full diagram to make this change.');
}

async function assertDeleteKeyRemovesNothingWhenOneSelectedBlockIsRefused() {
    await enableOnePathView();
    await dispatchMouseClickOnNode('B_YES', Modifier.Meta);
    await dispatchMouseClickOnNode('Q_ASK', Modifier.Meta);
    const before = await readSource();
    await dispatchKeyPress(KeyName.Delete);
    assert.equal(await readSource(), before);
    assert.equal(await readNotice(), 'Show the full diagram to remove a decision.');
}

async function assertInsertDecisionAfterInAViewSplicesOneChoiceIntoTheArrow() {
    await assertDecisionSplicedWithOneChoice('insert-decision-after');
}

// Disabled: the menu has no Add Decision After item; the Insert Decision After test above proves the same splice (task 188).
// test('test_add_decision_after_in_a_view_splices_one_choice_into_the_arrow', async () => {
//     await assertDecisionSplicedWithOneChoice('add-decision-after');
// });

async function assertInsertDecisionAfterInTheFullDiagramKeepsTwoChoices() {
    await loadFullDiagram();
    await dispatchNodeClick('B_YES');
    await triggerInspectorAction('insert-decision-after');
    const source = await readSource();
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_Y'), source);
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_N'), source);
}

async function assertRefusedEditShowsANoticeThatSaysWhy() {
    await enableOnePathView();
    // The menu opens in a view; the Add Static Block item refuses.
    await executeExpression("document.getElementById('inspectorNotice').hidden = true");
    await triggerRightClickOnEmptySpaceWithMouse();
    await dispatchClickOnActionMenuItemByText('Add Static Block');
    assert.equal(await readNotice(), 'Show the full diagram to make this change.');
}

function registerFilteredRouteViewEditRulesRefusedEditsSuite() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_destination_change_is_refused_in_a_view', assertDestinationChangeIsRefusedInAView);
    test('test_delete_key_removes_nothing_when_one_selected_block_is_refused', assertDeleteKeyRemovesNothingWhenOneSelectedBlockIsRefused);
    test('test_insert_decision_after_in_a_view_splices_one_choice_into_the_arrow', assertInsertDecisionAfterInAViewSplicesOneChoiceIntoTheArrow);
    test('test_insert_decision_after_in_the_full_diagram_keeps_two_choices', assertInsertDecisionAfterInTheFullDiagramKeepsTwoChoices);
    test('test_refused_edit_shows_a_notice_that_says_why', assertRefusedEditShowsANoticeThatSaysWhy);
}

describe('filtered_route_view_edit_rules_refused_edits', registerFilteredRouteViewEditRulesRefusedEditsSuite);
