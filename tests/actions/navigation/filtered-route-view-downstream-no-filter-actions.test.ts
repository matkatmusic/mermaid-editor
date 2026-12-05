import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
// import { executeExpression, send, waitMilliseconds } from '../../cdp.ts';
import { executeExpression, send } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { selectDestination, triggerInspectorAction } from '../../inspector-helpers.ts';
import { KeyName, Modifier, dispatchMouseClickOnNode, dispatchKeyPress } from '../../real-input.ts';
import { readSource, triggerInspectorActionByName, selectBlock, loadFullDiagramAndSelectDownstreamView } from './filtered-route-view-downstream-helpers.ts';

async function assertDestinationRowShowsWithNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    await selectBlock('B_YES');
    assert.equal(await executeExpression("document.getElementById('destinationRow').hidden"), false);
}

async function assertInsertDecisionAfterWithNoFilterKeepsTwoChoices() {
    await loadFullDiagramAndSelectDownstreamView();
    await selectBlock('B_YES');
    await triggerInspectorActionByName('insert-decision-after');
    assert.ok((await readSource()).includes('Q_NEW_1 --> Q_CHOICE_NEW_1_N'));
}

async function assertAddDecisionAfterWithNoFilterReplacesTheDestination() {
    await loadFullDiagramAndSelectDownstreamView();
    await selectBlock('B_YES');
    // await triggerInspectorActionByName('add-decision-after');
    await selectDestination('new-decision');
    assert.ok((await readSource()).includes('Q_NEW_1 --> Q_CHOICE_NEW_1_N'));
}

async function assertDeleteKeyRemovesADecisionWithNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnNode('Q_ASK', Modifier.Meta);
    await dispatchKeyPress(KeyName.Delete);
    // await waitMilliseconds(600);
    assert.ok(!(await readSource()).includes('Q_ASK{{'));
}

// test('test_shift_click_adds_an_arrow_with_no_filter', async () => {
async function assertTheLinkButtonAddsAnArrowWithNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    await selectBlock('B_END');
    // await dispatchShiftClick('B_NO');
    await executeExpression(`document.querySelector('#diagram [id*="flowchart-B_NO-"]').dispatchEvent(new MouseEvent('click', { bubbles: true, metaKey: true }))`);
    // await executeExpression("document.getElementById('multiLinkBtn').click(); editorActionPromise");
    await triggerInspectorAction('link-nodes');
    assert.ok((await readSource()).includes('B_END --> B_NO'));
}

async function assertRightClickOpensTheAddBlockMenuWithNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    //    const point = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const point: { x: number; y: number } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const rect = document.getElementById('output').getBoundingClientRect();
        return { x: rect.left + 30, y: rect.top + 30 };
    })())`));
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'right', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'right', clickCount: 1 });
    // await waitMilliseconds(200);
    assert.equal(await executeExpression("document.getElementById('viewportMenu').hidden"), false);
    await executeExpression("document.getElementById('viewportMenu').hidden = true");
}

function registerNoFilterActionTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_destination_row_shows_with_no_filter', assertDestinationRowShowsWithNoFilter);
    test('test_insert_decision_after_with_no_filter_keeps_two_choices', assertInsertDecisionAfterWithNoFilterKeepsTwoChoices);
    test('test_add_decision_after_with_no_filter_replaces_the_destination', assertAddDecisionAfterWithNoFilterReplacesTheDestination);
    test('test_delete_key_removes_a_decision_with_no_filter', assertDeleteKeyRemovesADecisionWithNoFilter);
    // test('test_shift_click_adds_an_arrow_with_no_filter', async () => {
    test('test_the_link_button_adds_an_arrow_with_no_filter', assertTheLinkButtonAddsAnArrowWithNoFilter);
    test('test_right_click_opens_the_add_block_menu_with_no_filter', assertRightClickOpensTheAddBlockMenuWithNoFilter);
}

describe('filtered route view downstream no filter actions', registerNoFilterActionTests);
