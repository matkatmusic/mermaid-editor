import '../../../tests/replace-page-elements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Edge, EditorGraph } from '../../model/editor-types.ts';

// Loaded here: a static import links the page elements before the first file replaces them.
const { buildSideAreaHtml } = await import('./phone-side-html.ts');

function buildGraphWithNotes(notes: Record<string, string>) {
    const nodes = new Map<string, { kind: string; note: string }>();
    for (const id of ['A', 'B', 'C'])
        nodes.set(id, { kind: 'block', note: notes[id] ?? '' });
    return { nodes } as unknown as EditorGraph;
}

function checkEmptyTextForNodeWithOneParentAndNoNote() {
    // Scenario: nothing to show above the node.
    const edges: Edge[] = [['A', 'C']];
    assert.equal(buildSideAreaHtml('C', 'A', new Set(['A', 'C']), edges, buildGraphWithNotes({})), '');
}

function checkSidePathButtonShowsPathLength() {
    // Scenario: node C has the main parent A and the side parent B. The side path is closed.
    const edges: Edge[] = [['A', 'C'], ['B', 'C']];
    const html = buildSideAreaHtml('C', 'A', new Set(['A', 'C']), edges, buildGraphWithNotes({}));
    assert.ok(html.includes('phone-merge-area'));
    assert.ok(html.includes('phone-main-arrow'));
    assert.ok(html.includes('(1)</button>'));
}

function checkNoteMarkShowsWithoutMergeArea() {
    // Scenario: node C has one parent and a note. Only the note mark shows.
    const edges: Edge[] = [['A', 'C']];
    const html = buildSideAreaHtml('C', 'A', new Set(['A', 'C']), edges, buildGraphWithNotes({ C: 'hello' }));
    assert.ok(html.includes('data-note-of="C"'));
    assert.ok(!html.includes('phone-merge-area'));
}

test('test_buildSideAreaHtml_returns_empty_text_for_a_node_with_one_parent_and_no_note', checkEmptyTextForNodeWithOneParentAndNoNote);
test('test_buildSideAreaHtml_shows_a_side_path_button_with_the_path_length', checkSidePathButtonShowsPathLength);
test('test_buildSideAreaHtml_shows_the_note_mark_without_a_merge_area', checkNoteMarkShowsWithoutMergeArea);
