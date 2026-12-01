import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks, SERVER_PORT } from '../../browser-harness.ts';
import { executeExpression, send, waitForEditorAction, waitForExpression, waitForFunction } from '../../cdp.ts';
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../editor-helpers.ts';
import { clickNodeWithMouse, Modifier } from '../../real-input.ts';
import { dispatchClickWithMouse } from '../../filtered-route-view-helpers.ts';
import { typeSearch } from '../../search-helpers.ts';

registerBrowserHooks(import.meta.url);

const STORAGE_KEY = 'copyIdOnSelect';
const THREE_BLOCKS = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B';

// All test files share one Chrome, so no test leaves the key behind.
function removeStoredToggle() {
    return executeExpression(`localStorage.removeItem('${STORAGE_KEY}')`);
}

afterEach(removeStoredToggle);

async function reloadPage() {
    await send('Page.navigate', { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction('loadDiagram');
    await waitForExpression('state.watcher !== null');
}

async function startCopyTest() {
    await removeStoredToggle();
    await reloadPage();
    await openEditorDrawer();
    await resetEditorFixture();
    await setEditorSource(THREE_BLOCKS);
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

// function readTogglePressed() {
//     return executeExpression("document.getElementById('copyIdOnSelectBtn').getAttribute('aria-pressed')");
// }
function readToggleChecked() {
    return executeExpression("document.getElementById('copyIdOnSelectToggle').checked");
}

// The checkbox sits in the Options menu; the menu closes again so it covers no block.
async function clickCopyIdToggleInTheMenu() {
    await executeExpression("document.getElementById('viewOptionsMenu').open = true");
    await dispatchClickWithMouse('#copyIdOnSelectToggle');
    await executeExpression("document.getElementById('viewOptionsMenu').open = false");
}

// The control type and the text of its label.
function readControlKind(id: string) {
    return executeExpression(`(() => { const control = document.getElementById('${id}'); return [control.type, control.parentElement.tagName, control.parentElement.textContent.trim()].join('|'); })()`);
}

// Disabled: the "Copy ID on select" checkbox is gone.
test.skip('test_copy_id_on_select_is_a_checkbox_like_functions_only', async () => {
    await startCopyTest();
    // Step: Functions only is a checkbox inside its label.
    assert.equal(await readControlKind('functionsOnlyToggle'), 'checkbox|LABEL|Functions only');
    // Step: Copy ID on select is the same kind of control.
    assert.equal(await readControlKind('copyIdOnSelectToggle'), 'checkbox|LABEL|Copy ID on select');
});

// Disabled: the "Copy ID on select" checkbox is gone.
test.skip('test_copy_id_on_select_is_on_at_first_load', async () => {
    await startCopyTest();
    // assert.equal(await readTogglePressed(), 'true');
    assert.equal(await readToggleChecked(), true);
});

// Disabled: a click on a node copies nothing.
test.skip('test_click_on_a_block_copies_its_id_when_on', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_B');
    assert.deepEqual(await readCopiedTexts(), ['B_B']);
});

test('test_clicks_on_blocks_keep_the_text_of_the_clipboard', async () => {
    await startCopyTest();
    await executeExpression("navigator.clipboard.writeText('X')");
    await clickNodeWithMouse('B_B');
    await clickNodeWithMouse('B_C', Modifier.Meta);
    assert.deepEqual(await readCopiedTexts(), ['X']);
});

test('test_copy_id_button_sits_directly_after_the_name_check', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_B');
    assert.equal(await executeExpression("document.getElementById('nodeNameCheck').nextElementSibling.id"), 'nodeCopyIdBtn');
    assert.equal(await executeExpression("document.getElementById('nodeCopyIdBtn').textContent"), 'copy ID');
});

test('test_copy_id_button_copies_the_id_of_the_selected_block', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_B');
    await clearCopiedTexts();
    await dispatchClickWithMouse('#nodeCopyIdBtn');
    assert.deepEqual(await readCopiedTexts(), ['B_B']);
});

test('test_copy_id_button_is_hidden_while_the_name_check_shows_an_error', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_B');
    await executeExpression("(() => { const box = document.getElementById('nodeNameInput'); box.focus(); box.select(); })()");
    await send('Input.insertText', { text: 'bad-name' });
    assert.equal(await executeExpression("document.getElementById('nodeCopyIdBtn').checkVisibility()"), false);
});

test('test_copy_ids_button_copies_the_selected_ids_in_click_order', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_C');
    await clickNodeWithMouse('B_A', Modifier.Meta);
    await clearCopiedTexts();
    await dispatchClickWithMouse('#multiCopyIdsBtn');
    assert.deepEqual(await readCopiedTexts(), ['B_C\nB_A']);
});

// Disabled: the "Copy ID on select" checkbox is gone.
test.skip('test_click_on_a_block_copies_nothing_when_off', async () => {
    await startCopyTest();
    // await dispatchClickWithMouse('#copyIdOnSelectBtn');
    // await dispatchClickWithMouse('#copyIdOnSelectToggle');
    await clickCopyIdToggleInTheMenu();
    await clickNodeWithMouse('B_B');
    assert.deepEqual(await readCopiedTexts(), []);
});

test('test_click_that_the_program_makes_copies_nothing', async () => {
    await startCopyTest();
    await dispatchNodeClick('B_B');
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_B');
    assert.deepEqual(await readCopiedTexts(), []);
});

test('test_search_selection_copies_nothing', async () => {
    await startCopyTest();
    await typeSearch('B_C');
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_C');
    assert.deepEqual(await readCopiedTexts(), []);
});

// Disabled: a click on a node copies nothing.
test.skip('test_command_click_on_a_second_block_copies_both_ids_in_click_order', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_C');
    await clearCopiedTexts();
    await clickNodeWithMouse('B_A', Modifier.Meta);
    assert.deepEqual(await readCopiedTexts(), ['B_C\nB_A']);
});

// Disabled: a click on a node copies nothing.
test.skip('test_command_click_that_takes_a_block_out_copies_the_ids_that_stay', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_A');
    await clickNodeWithMouse('B_B', Modifier.Meta);
    await clickNodeWithMouse('B_C', Modifier.Meta);
    await clearCopiedTexts();
    await clickNodeWithMouse('B_B', Modifier.Meta);
    assert.deepEqual(await readCopiedTexts(), ['B_A\nB_C']);
});

test('test_command_click_that_takes_out_the_last_block_copies_nothing', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_A');
    await clearCopiedTexts();
    await clickNodeWithMouse('B_A', Modifier.Meta);
    assert.equal(await executeExpression('state.selectedEditorNodeId'), null);
    assert.deepEqual(await readCopiedTexts(), []);
});

// Disabled: a click on a node copies nothing.
test.skip('test_first_shift_click_copies_the_id', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_B', Modifier.Shift);
    assert.deepEqual(await readCopiedTexts(), ['B_B']);
});

// Disabled: Shift-click linking is off.
test.skip('test_connecting_shift_click_copies_nothing', async () => {
    await startCopyTest();
    await clickNodeWithMouse('B_A');
    await clearCopiedTexts();
    await clickNodeWithMouse('B_C', Modifier.Shift);
    await waitForEditorAction();
    assert.match(await executeExpression<string>('codeBox.value'), /B_A --> B_C/);
    assert.deepEqual(await readCopiedTexts(), []);
});

// Disabled: the "Copy ID on select" checkbox is gone.
test.skip('test_copy_id_on_select_off_state_survives_a_reload', async () => {
    await startCopyTest();
    // await dispatchClickWithMouse('#copyIdOnSelectBtn');
    // await dispatchClickWithMouse('#copyIdOnSelectToggle');
    await clickCopyIdToggleInTheMenu();
    await reloadPage();
    // assert.equal(await readTogglePressed(), 'false');
    assert.equal(await readToggleChecked(), false);
});
