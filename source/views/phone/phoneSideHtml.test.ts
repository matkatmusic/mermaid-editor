import '../../../tests/replacePageElements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Edge, EditorGraph } from '../../model/editor-types.ts';

// Loaded here: a static import links the page elements before the first file replaces them.
async function loadBuildSideAreaHtml() {
    const { buildSideAreaHtml } = await import('./phoneSideHtml.ts');
    return buildSideAreaHtml;
}

function buildGraphWithNotes(notes: Record<string, string>) {
    const nodes = new Map<string, { kind: string; note: string }>();
    for (const id of ['A', 'B', 'C'])
        nodes.set(id, { kind: 'block', note: notes[id] ?? '' });
    return { nodes } as unknown as EditorGraph;
}

async function assertEmptyTextForNodeWithOneParentAndNoNote() {
    // Scenario: nothing to show above the node.
    const buildSideAreaHtml = await loadBuildSideAreaHtml();
    const edges: Edge[] = [['A', 'C']];
    assert.equal(buildSideAreaHtml('C', 'A', new Set(['A', 'C']), edges, buildGraphWithNotes({})), '');
}

async function assertSidePathButtonShowsPathLength() {
    // Scenario: node C has the main parent A and the side parent B. The side path is closed.
    const buildSideAreaHtml = await loadBuildSideAreaHtml();
    const edges: Edge[] = [['A', 'C'], ['B', 'C']];
    const html = buildSideAreaHtml('C', 'A', new Set(['A', 'C']), edges, buildGraphWithNotes({}));
    assert.ok(html.includes('phone-merge-area'));
    assert.ok(html.includes('phone-main-arrow'));
    assert.ok(html.includes('(1)</button>'));
}

async function assertNoteMarkShowsWithoutMergeArea() {
    // Scenario: node C has one parent and a note. Only the note mark shows.
    const buildSideAreaHtml = await loadBuildSideAreaHtml();
    const edges: Edge[] = [['A', 'C']];
    const html = buildSideAreaHtml('C', 'A', new Set(['A', 'C']), edges, buildGraphWithNotes({ C: 'hello' }));
    assert.ok(html.includes('data-note-of="C"'));
    assert.ok(!html.includes('phone-merge-area'));
}

test('test_buildSideAreaHtml_returns_empty_text_for_a_node_with_one_parent_and_no_note', assertEmptyTextForNodeWithOneParentAndNoNote);
test('test_buildSideAreaHtml_shows_a_side_path_button_with_the_path_length', assertSidePathButtonShowsPathLength);
test('test_buildSideAreaHtml_shows_the_note_mark_without_a_merge_area', assertNoteMarkShowsWithoutMergeArea);
