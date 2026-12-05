import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getNewDocumentSource } from "./fileMenuHelpers.ts";

interface MenuPlacement {
    bareInHeader: boolean[];
    inMenu: boolean[];
}

interface SaveOutcome {
    posted: string | null;
    open: boolean;
}

interface OpenFileOutcome {
    clicked: boolean;
    open: boolean;
}

interface ZIndexes {
    menu: number;
    widget: number;
}

function parseJsonText<Parsed>(text: string): Parsed {
    return JSON.parse(text) as Parsed;
}

function executeResetButtonClick() {
    return executeExpression("document.getElementById('resetBtn').click()");
}

async function assertFourActionsLiveInsideTheFileMenu() {
    // Step: the four actions are no longer bare toolbar buttons and now live inside #fileMenu.
    const text = await executeExpression<string>(`JSON.stringify({
    bareInHeader: ['newBtn','saveBtn','openFileBtn','resetBtn'].map(id => !!document.querySelector('#header > #' + id)),
    inMenu: ['newBtn','saveBtn','openFileBtn','resetBtn'].map(id => !!document.querySelector('#fileMenu #' + id)),
  })`);
    const placement = parseJsonText<MenuPlacement>(text);
    assert.deepEqual(placement.bareInHeader, [false, false, false, false]);
    assert.deepEqual(placement.inMenu, [true, true, true, true]);
}

async function assertResetEntryClearsThePhonePathAndClosesTheMenu() {
    // Step: Reset entry clears a chosen phone path and closes the menu.
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForExpression("selectedEditorNodeId === 'Q_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID'"); // no scroll wait: the test asserts nothing about the scroll position
    assert.equal(await executeExpression("phonePath.length"), 1);
    await executeExpression("document.getElementById('fileMenu').open = true");
    // Reset keeps the diagram text, so the wait is for the end of render().
    await executeAndWaitForRender(executeResetButtonClick);
    assert.equal(await executeExpression("phonePath.length"), 0);
    assert.equal(await executeExpression("document.getElementById('fileMenu').open"), false);
}

async function executeSaveEntryClickWhileRecordingThePutRequest() {
    await executeExpression(`(() => {
    window.posted = null;
    window.originalFetch = window.fetch;
    window.fetch = (url, opts) => { if (opts && opts.method === 'PUT') posted = String(url); return originalFetch(url, opts); };
    document.getElementById('fileMenu').open = true;
    document.getElementById('saveBtn').click();
  })()`);
    await waitForExpression("document.getElementById('status').textContent === 'Saved accountability.mmd'");
}

async function assertSaveEntryPutsTheDiagramAndClosesTheMenu() {
    // Step: Save entry PUTs the diagram to the server and closes the menu.
    await executeSaveEntryClickWhileRecordingThePutRequest();
    const text = await executeExpression<string>(`(() => {
    window.fetch = originalFetch;
    return JSON.stringify({ posted, open: document.getElementById('fileMenu').open });
  })()`);
    const saved = parseJsonText<SaveOutcome>(text);
    assert.ok(saved.posted?.includes('/api/diagrams/'));
    assert.equal(saved.open, false);
}

async function assertOpenFileEntryShowsTheOsDialogAndClosesTheMenu() {
    // Step: Open file entry shows the OS open dialog and closes the menu.
    const text = await executeExpression<string>(`(() => {
    let clicked = false;
    const originalFetch = window.fetch;
    window.fetch = (url, opts) => { if (url === '/api/open-file') { clicked = true; return new Promise(() => {}); } return originalFetch(url, opts); };
    document.getElementById('fileMenu').open = true;
    document.getElementById('openFileBtn').click();
    window.fetch = originalFetch;
    return JSON.stringify({ clicked, open: document.getElementById('fileMenu').open });
  })()`);
    const opened = parseJsonText<OpenFileOutcome>(text);
    assert.equal(opened.clicked, true);
    assert.equal(opened.open, false);
}

async function assertNewEntryResetsTheEditorSourceAndClosesTheMenu() {
    // Step: New entry resets the editor source and closes the menu.
    await executeExpression("document.getElementById('fileMenu').open = true");
    await executeExpression("document.getElementById('newBtn').click()");
    await waitForExpression("!!document.querySelector('#diagram [id*=\"flowchart-B_NEW-\"]')");
    assert.equal(await executeExpression("codeBox.value"), getNewDocumentSource());
    assert.equal(await executeExpression("document.getElementById('fileMenu').open"), false);
}

async function assertFileMenuReplacesTheFourToolbarButtons() {
    // Scenario: four file actions live in one dropdown menu; entries keep old ids and handlers.
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
    // A load starts the phone path at the selected block, and this test starts with no path.
    await executeAndWaitForRender(executeResetButtonClick);
    await assertFourActionsLiveInsideTheFileMenu();
    await assertResetEntryClearsThePhonePathAndClosesTheMenu();
    await assertSaveEntryPutsTheDiagramAndClosesTheMenu();
    await assertOpenFileEntryShowsTheOsDialogAndClosesTheMenu();
    await assertNewEntryResetsTheEditorSourceAndClosesTheMenu();
    // Step: restore the accountability diagram so later runs start clean.
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

async function assertOpenFileMenuListStacksAboveTheSelectedItemWidget() {
    await executeExpression("document.getElementById('fileMenu').open = true");
    const zIndexes = await executeExpression<ZIndexes>("({ menu: Number(getComputedStyle(document.getElementById('fileMenuItems')).zIndex), widget: Number(getComputedStyle(document.getElementById('nodeInspector')).zIndex) })");
    assert.ok(zIndexes.menu > zIndexes.widget);
}

async function assertFileMenuHasNoDiagramsSubmenu() {
    // Step: the page has no Diagrams submenu and no diagram list.
    assert.equal(await executeExpression("document.getElementById('diagramsMenu')"), null);
    assert.equal(await executeExpression("document.getElementById('diagramSelect')"), null);
}

function registerFileMenuTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_file_menu_replaces_the_four_toolbar_buttons', assertFileMenuReplacesTheFourToolbarButtons);
    test('test_open_file_menu_list_stacks_above_the_selected_item_widget', assertOpenFileMenuListStacksAboveTheSelectedItemWidget);
    test('test_file_menu_has_no_diagrams_submenu', assertFileMenuHasNoDiagramsSubmenu);
}

describe("file menu", registerFileMenuTests);
