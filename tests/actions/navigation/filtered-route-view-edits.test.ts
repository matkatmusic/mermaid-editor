import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeAndWaitForRender, executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { KeyName, dispatchMouseClickOnNode, dispatchKeyPress } from '../../real-input.ts';
import { FILTERED_ROUTE_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, readErrorLog } from '../../filtered-route-view-helpers.ts';
import { readSelectedId, selectBlock, setEditorSourceAndSelectOnePathView } from './filtered-route-view-edits-helpers.ts';

// A second decision that only the No path reaches.
function getTwoDecisionSource(): string {
    return FILTERED_ROUTE_VIEW_SOURCE.replace('  B_NO --> B_END', [
        '  Q_SECOND{{"Second?"}}',
        '  Q_CHOICE_SECOND_YES["Yes"]',
        '  B_NO --> Q_SECOND',
        '  Q_SECOND --> Q_CHOICE_SECOND_YES',
        '  Q_CHOICE_SECOND_YES --> B_END',
    ].join('\n'));
}

function executeTypeSearchTextExpression() {
    return executeExpression("(() => { const input = document.getElementById('searchInput'); input.value = ' block\"'; input.dispatchEvent(new Event('input', { bubbles: true })); })()");
}

function executeClickSearchNextExpression() {
    return executeExpression("document.getElementById('searchNextBtn').click()");
}

async function assertNextPathButtonClearsASelectionTheNewPathDoesNotHold() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await readSelectedId(), null);
}

async function assertNextPathButtonKeepsASelectionTheNewPathHolds() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_END');
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await readSelectedId(), 'B_END');
}

async function assertSearchInAViewSkipsBlocksTheViewDoesNotDraw() {
    await setEditorSourceAndSelectOnePathView();
    await executeAndWaitForRender(executeTypeSearchTextExpression);
    assert.equal(await readSelectedId(), 'B_YES');
    await executeAndWaitForRender(executeClickSearchNextExpression);
    assert.equal(await readSelectedId(), 'B_YES');
}

async function assertWalkBackInAViewSkipsBlocksTheViewDoesNotDraw() {
    await setEditorSourceAndSelectOnePathView();
    // B_END has two parents; the first path draws only B_YES.
    await selectBlock('B_END');
    await executeExpression("document.getElementById('walkBackBtn').click()");
    assert.equal(await readSelectedId(), 'B_YES');
}

async function assertArrowKeysInAViewSkipBlocksTheViewDoesNotDraw() {
    await setEditorSourceAndSelectOnePathView();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await dispatchMouseClickOnNode('Q_ASK');
    await dispatchKeyPress(KeyName.ArrowDown);
    assert.equal(await readSelectedId(), 'Q_CHOICE_ASK_NO');
}

async function assertDecisionButtonsInAViewSkipBlocksTheViewDoesNotDraw() {
    await setEditorSourceAndSelectOnePathView(getTwoDecisionSource());
    await dispatchMouseClickAndWaitForRender('#nextDecisionBtn');
    await dispatchMouseClickAndWaitForRender('#nextDecisionBtn');
    assert.equal(await readSelectedId(), 'Q_ASK');
    assert.equal(await readErrorLog(), '');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_next_path_button_clears_a_selection_the_new_path_does_not_hold', assertNextPathButtonClearsASelectionTheNewPathDoesNotHold);
    test('test_next_path_button_keeps_a_selection_the_new_path_holds', assertNextPathButtonKeepsASelectionTheNewPathHolds);
    test('test_search_in_a_view_skips_blocks_the_view_does_not_draw', assertSearchInAViewSkipsBlocksTheViewDoesNotDraw);
    test('test_walk_back_in_a_view_skips_blocks_the_view_does_not_draw', assertWalkBackInAViewSkipsBlocksTheViewDoesNotDraw);
    test('test_arrow_keys_in_a_view_skip_blocks_the_view_does_not_draw', assertArrowKeysInAViewSkipBlocksTheViewDoesNotDraw);
    test('test_decision_buttons_in_a_view_skip_blocks_the_view_does_not_draw', assertDecisionButtonsInAViewSkipBlocksTheViewDoesNotDraw);
}

if (import.meta.main) {
    main();
}
