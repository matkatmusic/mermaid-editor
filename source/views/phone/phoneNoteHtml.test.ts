import '../../../tests/replacePageElements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { EditorGraph } from '../../model/editorTypes.ts';

// Loaded inside a function: a static import links the page elements before the first file replaces them.
async function loadPhoneNoteModules() {
    // const { state } = await import('../../app/state.ts');
    const { getState } = await import('../../app/state.ts');
    const state = getState();
    const { addChoiceNote, buildNoteParts, getButtonArrowHtml } = await import('./phoneNoteHtml.ts');
    return { state, addChoiceNote, buildNoteParts, getButtonArrowHtml };
}

function createGraphWithNote(nodeId: string, note: string) {
    return { nodes: new Map([[nodeId, { note }]]) } as unknown as EditorGraph;
}

async function test_getButtonArrowHtml_returns_the_arrow_element() {
    // Scenario: the arrow is one empty element with the arrow class.
    const { getButtonArrowHtml } = await loadPhoneNoteModules();
    assert.equal(getButtonArrowHtml(), '<i class="phone-button-arrow"></i>');
}

async function test_buildNoteParts_returns_undefined_when_the_node_has_no_note() {
    // Scenario: a node with an empty note has no mark and no note box.
    const { buildNoteParts } = await loadPhoneNoteModules();
    assert.equal(buildNoteParts('A', createGraphWithNote('A', '')), undefined);
}

async function test_buildNoteParts_shows_a_closed_note_as_a_mark_without_a_box() {
    // Scenario: a note that is not open has a "note" mark and an empty note box.
    const { state, buildNoteParts } = await loadPhoneNoteModules();
    state.loadedPath = '/diagram.mmd';
    state.phoneOpenKeys.clear();
    const parts = buildNoteParts('A', createGraphWithNote('A', 'hello'));
    assert.ok(parts?.mark.includes('<span>note</span>'));
    assert.equal(parts?.noteBox, '');
}

async function test_buildNoteParts_shows_an_open_note_as_a_hide_mark_with_a_box() {
    // Scenario: an open note has a "hide" mark and a box with the note text.
    const { state, buildNoteParts } = await loadPhoneNoteModules();
    state.loadedPath = '/diagram.mmd';
    state.phoneOpenKeys.clear();
    state.phoneOpenKeys.add('/diagram.mmd|note:A');
    const parts = buildNoteParts('A', createGraphWithNote('A', 'hello'));
    assert.ok(parts?.mark.includes('<span>hide</span>'));
    assert.ok(parts?.noteBox.includes('>hello</div>'));
}

async function test_addChoiceNote_returns_the_button_alone_when_the_choice_has_no_note() {
    // Scenario: no note means the button html comes back unchanged.
    const { addChoiceNote } = await loadPhoneNoteModules();
    assert.equal(addChoiceNote('<b></b>', 'A', '1', createGraphWithNote('A', '')), '<b></b>');
}

async function test_addChoiceNote_puts_the_note_area_and_button_in_one_cell() {
    // Scenario: a choice with a note is wrapped in a cell with the flex style.
    const { state, addChoiceNote } = await loadPhoneNoteModules();
    state.loadedPath = '/diagram.mmd';
    state.phoneOpenKeys.clear();
    const html = addChoiceNote('<b></b>', 'A', '2', createGraphWithNote('A', 'hello'));
    assert.ok(html.startsWith('<div class="phone-choice-cell" style="flex:2">'));
    assert.ok(html.endsWith('<b></b></div>'));
    assert.ok(html.includes('class="phone-note-area"'));
}

test('test_getButtonArrowHtml_returns_the_arrow_element', test_getButtonArrowHtml_returns_the_arrow_element);
test('test_buildNoteParts_returns_undefined_when_the_node_has_no_note', test_buildNoteParts_returns_undefined_when_the_node_has_no_note);
test('test_buildNoteParts_shows_a_closed_note_as_a_mark_without_a_box', test_buildNoteParts_shows_a_closed_note_as_a_mark_without_a_box);
test('test_buildNoteParts_shows_an_open_note_as_a_hide_mark_with_a_box', test_buildNoteParts_shows_an_open_note_as_a_hide_mark_with_a_box);
test('test_addChoiceNote_returns_the_button_alone_when_the_choice_has_no_note', test_addChoiceNote_returns_the_button_alone_when_the_choice_has_no_note);
test('test_addChoiceNote_puts_the_note_area_and_button_in_one_cell', test_addChoiceNote_puts_the_note_area_and_button_in_one_cell);
