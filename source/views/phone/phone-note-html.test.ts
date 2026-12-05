import '../../../tests/replace-page-elements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { EditorGraph } from '../../model/editor-types.ts';

// Loaded here: a static import links the page elements before the first file replaces them.
const { state } = await import('../../app/state.ts');
const { addChoiceNote, buildNoteParts, getButtonArrowHtml } = await import('./phone-note-html.ts');

function makeGraphWithNote(nodeId: string, note: string) {
    return { nodes: new Map([[nodeId, { note }]]) } as unknown as EditorGraph;
}

test('test_getButtonArrowHtml_returns_the_arrow_element', () => {
    // Scenario: the arrow is one empty element with the arrow class.
    assert.equal(getButtonArrowHtml(), '<i class="phone-button-arrow"></i>');
});

test('test_buildNoteParts_returns_undefined_when_the_node_has_no_note', () => {
    // Scenario: a node with an empty note has no mark and no note box.
    assert.equal(buildNoteParts('A', makeGraphWithNote('A', '')), undefined);
});

test('test_buildNoteParts_shows_a_closed_note_as_a_mark_without_a_box', () => {
    // Scenario: a note that is not open has a "note" mark and an empty note box.
    state.loadedPath = '/diagram.mmd';
    state.phoneOpenKeys.clear();
    const parts = buildNoteParts('A', makeGraphWithNote('A', 'hello'));
    assert.ok(parts?.mark.includes('<span>note</span>'));
    assert.equal(parts?.noteBox, '');
});

test('test_buildNoteParts_shows_an_open_note_as_a_hide_mark_with_a_box', () => {
    // Scenario: an open note has a "hide" mark and a box with the note text.
    state.loadedPath = '/diagram.mmd';
    state.phoneOpenKeys.clear();
    state.phoneOpenKeys.add('/diagram.mmd|note:A');
    const parts = buildNoteParts('A', makeGraphWithNote('A', 'hello'));
    assert.ok(parts?.mark.includes('<span>hide</span>'));
    assert.ok(parts?.noteBox.includes('>hello</div>'));
});

test('test_addChoiceNote_returns_the_button_alone_when_the_choice_has_no_note', () => {
    // Scenario: no note means the button html comes back unchanged.
    assert.equal(addChoiceNote('<b></b>', 'A', '1', makeGraphWithNote('A', '')), '<b></b>');
});

test('test_addChoiceNote_puts_the_note_area_and_button_in_one_cell', () => {
    // Scenario: a choice with a note is wrapped in a cell with the flex style.
    state.loadedPath = '/diagram.mmd';
    state.phoneOpenKeys.clear();
    const html = addChoiceNote('<b></b>', 'A', '2', makeGraphWithNote('A', 'hello'));
    assert.ok(html.startsWith('<div class="phone-choice-cell" style="flex:2">'));
    assert.ok(html.endsWith('<b></b></div>'));
    assert.ok(html.includes('class="phone-note-area"'));
});
