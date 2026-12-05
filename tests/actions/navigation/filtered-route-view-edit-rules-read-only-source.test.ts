import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks, SERVER_PORT } from '../../browser-harness.ts';
import { executeAndWaitForRender, executeExpression, waitForExpression, waitForRender } from '../../cdp.ts';
import { openEditorDrawer, resetEditorFixture } from '../../editor-helpers.ts';
import { FILTERED_ROUTE_VIEW_SOURCE, FilteredRouteViewChoice, selectFilteredRouteView } from '../../filtered-route-view-helpers.ts';
import { isSourceReadOnly, enableOnePathView } from './filtered-route-view-edit-rules-helpers.ts';

async function assertSourceEditorIsReadOnlyWhileAViewIsOn() {
    await enableOnePathView();
    assert.equal(await isSourceReadOnly(), true);
}

async function assertSourceEditorAcceptsTypingAfterTheViewTurnsOff() {
    await enableOnePathView();
    await selectFilteredRouteView(FilteredRouteViewChoice.All);
    assert.equal(await isSourceReadOnly(), false);
}

async function assertSourceEditorAcceptsTypingAfterAnotherDiagramLoads() {
    await enableOnePathView();
    await resetEditorFixture();
    assert.equal(await isSourceReadOnly(), false);
}

async function assertSourceEditorAcceptsTypingAfterAFileOpens() {
    await enableOnePathView();
    await executeExpression(`renderOpenedFile('/tmp/path-view-rules.mmd', ${JSON.stringify(FILTERED_ROUTE_VIEW_SOURCE)})`);
    assert.equal(await isSourceReadOnly(), false);
}

function executeNewDiagramButtonClick() {
    return executeExpression("document.getElementById('newBtn').click()");
}

async function assertSourceEditorAcceptsTypingAfterANewDiagram() {
    await enableOnePathView();
    await executeAndWaitForRender(executeNewDiagramButtonClick);
    assert.equal(await isSourceReadOnly(), false);
}

async function assertSourceEditorStaysReadOnlyAfterAnExportInAView() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/view-export.mmd`, { method: 'PUT', body: FILTERED_ROUTE_VIEW_SOURCE });
    await executeExpression("loadDiagram('view-export.mmd')");
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await executeExpression("document.getElementById('exportAllPathsBtn').click()");
    await waitForExpression(`document.getElementById('status').textContent === 'Wrote 2 paths' && !document.getElementById('exportAllPathsBtn').disabled`);
    assert.equal(await executeExpression("document.getElementById('status').textContent"), 'Wrote 2 paths');
    assert.equal(await isSourceReadOnly(), true);
    await resetEditorFixture();
    await waitForRender();
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_source_editor_is_read_only_while_a_view_is_on', assertSourceEditorIsReadOnlyWhileAViewIsOn);
    test('test_source_editor_accepts_typing_after_the_view_turns_off', assertSourceEditorAcceptsTypingAfterTheViewTurnsOff);
    test('test_source_editor_accepts_typing_after_another_diagram_loads', assertSourceEditorAcceptsTypingAfterAnotherDiagramLoads);
    test('test_source_editor_accepts_typing_after_a_file_opens', assertSourceEditorAcceptsTypingAfterAFileOpens);
    test('test_source_editor_accepts_typing_after_a_new_diagram', assertSourceEditorAcceptsTypingAfterANewDiagram);
    test('test_source_editor_stays_read_only_after_an_export_in_a_view', assertSourceEditorStaysReadOnlyAfterAnExportInAView);
}

if (import.meta.main) {
    main();
}
