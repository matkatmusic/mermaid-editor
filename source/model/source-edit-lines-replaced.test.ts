import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { buildSourceWithLinesReplaced } from './source-edit-lines-replaced.ts';

function getSource(): string {
    return [
        'flowchart TD',
        '  B_START["Start"]',
        '  B_MIDDLE["Middle"]',
        '  B_END["End"]',
        '  B_START --> B_MIDDLE',
        '  B_MIDDLE --> B_END',
        '  classDef red fill:#f00,stroke:#000',
        '  class B_START,B_MIDDLE red',
    ].join('\n');
}

function getMiddleLineIndex(source: string): number {
    return source.split('\n').indexOf('  B_MIDDLE["Middle"]');
}

function assertNewLinesGoBeforeTheClassBlock(): void {
    // Step: replace nothing and add one line. Check the line sits right before the classDef line.
    const { graph } = parseEditorGraph(getSource());
    const lines = buildSourceWithLinesReplaced(graph, new Set<number>(), ['  B_NEW["New"]']).split('\n');
    assert.equal(lines.indexOf('  B_NEW["New"]'), lines.indexOf('  classDef red fill:#f00,stroke:#000') - 1);
}

function assertNewLinesGoAtTheEndWhenThereIsNoClassBlock(): void {
    // Step: use a source with no class lines. Check the new line is the last line.
    const { graph } = parseEditorGraph('flowchart TD\n  B_START["Start"]');
    const lines = buildSourceWithLinesReplaced(graph, new Set<number>(), ['  B_NEW["New"]']).split('\n');
    assert.equal(lines[lines.length - 1], '  B_NEW["New"]');
}

function assertRemovedLineIsDroppedAndItsIdLeavesTheClassLine(): void {
    // Step: remove the middle node and its two edges. Check the node line and its id are gone.
    const { graph } = parseEditorGraph(getSource());
    const removed = new Set<number>([2, 4, 5]);
    const result = buildSourceWithLinesReplaced(graph, removed, []);
    assert.ok(!result.includes('B_MIDDLE'));
    assert.ok(result.includes('  class B_START red'));
}

function assertClassLineIsDroppedWhenAllItsIdsAreDeleted(): void {
    // Step: remove both nodes of the class line. Check no class line is left.
    const { graph } = parseEditorGraph(getSource());
    const removed = new Set<number>([1, 2, 4, 5]);
    const result = buildSourceWithLinesReplaced(graph, removed, []);
    assert.ok(!result.includes('class B_START'));
}

function assertNodeStaysWhenNewLinesDeclareItAgain(): void {
    // Step: remove the middle node line but declare it again. Check the class line keeps the id.
    const { graph } = parseEditorGraph(getSource());
    const removed = new Set<number>([getMiddleLineIndex(getSource())]);
    const result = buildSourceWithLinesReplaced(graph, removed, ['  B_MIDDLE["Again"]']);
    assert.ok(result.includes('  class B_START,B_MIDDLE red'));
}

function assertNodeStaysWhenAKeptEdgeUsesIt(): void {
    // Step: remove only the middle node line. Check the kept edges still hold it and the class line keeps the id.
    const { graph } = parseEditorGraph(getSource());
    const removed = new Set<number>([getMiddleLineIndex(getSource())]);
    const result = buildSourceWithLinesReplaced(graph, removed, []);
    assert.ok(result.includes('  class B_START,B_MIDDLE red'));
}

test('test_new_lines_go_before_the_class_block', assertNewLinesGoBeforeTheClassBlock);

test('test_new_lines_go_at_the_end_when_there_is_no_class_block', assertNewLinesGoAtTheEndWhenThereIsNoClassBlock);

test('test_removed_line_is_dropped_and_its_id_leaves_the_class_line', assertRemovedLineIsDroppedAndItsIdLeavesTheClassLine);

test('test_class_line_is_dropped_when_all_its_ids_are_deleted', assertClassLineIsDroppedWhenAllItsIdsAreDeleted);

test('test_node_stays_when_new_lines_declare_it_again', assertNodeStaysWhenNewLinesDeclareItAgain);

test('test_node_stays_when_a_kept_edge_uses_it', assertNodeStaysWhenAKeptEdgeUsesIt);
