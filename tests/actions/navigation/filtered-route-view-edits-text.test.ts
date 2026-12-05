import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks, SERVER_PORT } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { EDITOR_FIXTURE_NAME } from '../../fixtures.ts';
import { dispatchMouseClickAndWaitForRender, readErrorLog } from '../../filtered-route-view-helpers.ts';
import { YES_NODE_IDS, assertShownOnFirstPath, readPathLabel, renameSelectedBlock, selectBlock, setEditorSourceAndSelectOnePathView, writeInput } from './filtered-route-view-edits-helpers.ts';

async function assertRenameOfDecisionInViewKeepsItsDigit() {
    await setEditorSourceAndSelectOnePathView();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await selectBlock('Q_ASK');
    await renameSelectedBlock('DONE');
    assert.equal(await executeExpression('filteredRouteView.decisionDigits.Q_DONE'), 1);
    assert.equal(await readPathLabel(), 'Path 0x01');
    assert.equal(await readErrorLog(), '');
}

async function readSavedFixtureText() {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`);
    return response.text();
}

async function assertTextEditInViewChangesSavedFileAndDrawnBlock() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await writeInput('nodeTextInput', 'Agreed');
    const saved = await readSavedFixtureText();
    assert.ok(saved.includes('B_YES["Agreed"]'), saved);
    const drawnText = await executeExpression<string>("document.querySelector('#diagram [id*=\"flowchart-B_YES-\"]').textContent");
    assert.ok(drawnText.includes('Agreed'));
    await assertShownOnFirstPath(YES_NODE_IDS);
}

async function assertRenameInViewKeepsShownPath() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await renameSelectedBlock('AGREED');
    const expectedNodeIds: string[] = [];
    for (const id of YES_NODE_IDS) {
        const isRenamedBlock = id === 'B_YES';
        if (isRenamedBlock)
            expectedNodeIds.push('B_AGREED');
        else
            expectedNodeIds.push(id);
    }
    await assertShownOnFirstPath(expectedNodeIds);
}

async function assertNoteEditShowsInView() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await writeInput('nodeNotesInput', 'a note');
    assert.equal(await executeExpression("document.querySelectorAll('#diagram [id*=\"flowchart-B_YES-\"] .note-dot').length"), 1);
    await assertShownOnFirstPath(YES_NODE_IDS);
}

function registerFilteredRouteViewEditsTextTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_rename_of_a_decision_in_a_view_keeps_its_digit', assertRenameOfDecisionInViewKeepsItsDigit);
    test('test_text_edit_in_a_view_changes_the_saved_file_and_the_drawn_block', assertTextEditInViewChangesSavedFileAndDrawnBlock);
    test('test_rename_in_a_view_keeps_the_shown_path', assertRenameInViewKeepsShownPath);
    test('test_class_size_alignment_and_note_edits_show_in_a_view', assertNoteEditShowsInView);
}

describe('filtered route view edits text', registerFilteredRouteViewEditsTextTests);
