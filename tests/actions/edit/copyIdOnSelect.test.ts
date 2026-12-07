import { afterEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks, SERVER_PORT } from '../../browser-harness.ts';
import { executeExpression, send, waitForExpression, waitForFunction } from '../../cdp.ts';
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../editor-helpers.ts';
import { dispatchMouseClickOnNode, Modifier } from '../../real-input.ts';
import { dispatchClickWithMouse } from '../../filtered-route-view-helpers.ts';
import { setSearchQuery } from '../../search-helpers.ts';

// All test files share one Chrome, so no test leaves the key behind.
function removeStoredToggle() {
    return executeExpression(`localStorage.removeItem('copyIdOnSelect')`);
}

async function refreshPage() {
    await send('Page.navigate', { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction('loadDiagram');
    await waitForExpression('state.watcher !== null');
}

async function initCopyTest() {
    await removeStoredToggle();
    await refreshPage();
    await openEditorDrawer();
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B');
    await selectEditorNode(null);
    // The test reads what the page writes to the clipboard.
    await executeExpression('window.copied = []; navigator.clipboard.writeText = async (text) => { window.copied.push(text); };');
}

async function readCopiedTexts(): Promise<string[]> {
    return JSON.parse(await executeExpression<string>('JSON.stringify(window.copied)'));
}

function clearCopiedTexts() {
    return executeExpression('window.copied = []');
}

async function assertClicksOnBlocksKeepTheTextOfTheClipboard() {
    await initCopyTest();
    await executeExpression("navigator.clipboard.writeText('X')");
    await dispatchMouseClickOnNode('B_B');
    await dispatchMouseClickOnNode('B_C', Modifier.Meta);
    assert.deepEqual(await readCopiedTexts(), ['X']);
}

async function assertCopyIdButtonSitsDirectlyAfterTheNameCheck() {
    await initCopyTest();
    await dispatchMouseClickOnNode('B_B');
    assert.equal(await executeExpression("document.getElementById('nodeNameCheck').nextElementSibling.id"), 'nodeCopyIdBtn');
    assert.equal(await executeExpression("document.getElementById('nodeCopyIdBtn').textContent"), 'copy ID');
}

async function assertCopyIdButtonCopiesTheIdOfTheSelectedBlock() {
    await initCopyTest();
    await dispatchMouseClickOnNode('B_B');
    await clearCopiedTexts();
    await dispatchClickWithMouse('#nodeCopyIdBtn');
    assert.deepEqual(await readCopiedTexts(), ['B_B']);
}

async function assertCopyIdButtonIsHiddenWhileTheNameCheckShowsAnError() {
    await initCopyTest();
    await dispatchMouseClickOnNode('B_B');
    await executeExpression("(() => { const box = document.getElementById('nodeNameInput'); box.focus(); box.select(); })()");
    await send('Input.insertText', { text: 'bad-name' });
    assert.equal(await executeExpression("document.getElementById('nodeCopyIdBtn').checkVisibility()"), false);
}

async function assertCopyIdsButtonCopiesTheSelectedIdsInClickOrder() {
    await initCopyTest();
    await dispatchMouseClickOnNode('B_C');
    await dispatchMouseClickOnNode('B_A', Modifier.Meta);
    await clearCopiedTexts();
    await dispatchClickWithMouse('#multiCopyIdsBtn');
    assert.deepEqual(await readCopiedTexts(), ['B_C\nB_A']);
}

async function assertClickThatTheProgramMakesCopiesNothing() {
    await initCopyTest();
    await dispatchNodeClick('B_B');
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_B');
    assert.deepEqual(await readCopiedTexts(), []);
}

async function assertSearchSelectionCopiesNothing() {
    await initCopyTest();
    await setSearchQuery('B_C');
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_C');
    assert.deepEqual(await readCopiedTexts(), []);
}

async function assertCommandClickThatTakesOutTheLastBlockCopiesNothing() {
    await initCopyTest();
    await dispatchMouseClickOnNode('B_A');
    await clearCopiedTexts();
    await dispatchMouseClickOnNode('B_A', Modifier.Meta);
    assert.equal(await executeExpression('state.selectedEditorNodeId'), null);
    assert.deepEqual(await readCopiedTexts(), []);
}

function registerCopyIdOnSelectTests() {
    registerBrowserHooks(import.meta.url);
    afterEach(removeStoredToggle);
    test('test_clicks_on_blocks_keep_the_text_of_the_clipboard', assertClicksOnBlocksKeepTheTextOfTheClipboard);
    test('test_copy_id_button_sits_directly_after_the_name_check', assertCopyIdButtonSitsDirectlyAfterTheNameCheck);
    test('test_copy_id_button_copies_the_id_of_the_selected_block', assertCopyIdButtonCopiesTheIdOfTheSelectedBlock);
    test('test_copy_id_button_is_hidden_while_the_name_check_shows_an_error', assertCopyIdButtonIsHiddenWhileTheNameCheckShowsAnError);
    test('test_copy_ids_button_copies_the_selected_ids_in_click_order', assertCopyIdsButtonCopiesTheSelectedIdsInClickOrder);
    test('test_click_that_the_program_makes_copies_nothing', assertClickThatTheProgramMakesCopiesNothing);
    test('test_search_selection_copies_nothing', assertSearchSelectionCopiesNothing);
    test('test_command_click_that_takes_out_the_last_block_copies_nothing', assertCommandClickThatTakesOutTheLastBlockCopiesNothing);
}

describe('copy id on select', registerCopyIdOnSelectTests);
