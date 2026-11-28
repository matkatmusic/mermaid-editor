import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { findBlockToSelectAfterRemoval, type Removal } from './removal-selection.ts';

function buildGraph(lines: string[]) {
    return parseEditorGraph(['flowchart TD', ...lines].join('\n')).graph;
}

function drawsEveryBlock() {
    return true;
}

// B_X has two parents; the text lists B_FIRST before B_SECOND.
const TWO_PARENTS = ['  B_FIRST["First"]', '  B_SECOND["Second"]', '  B_X["X"]', '  B_FIRST --> B_X', '  B_SECOND --> B_X'];
const TWO_PARENTS_WITHOUT_X = ['  B_FIRST["First"]', '  B_SECOND["Second"]'];

function buildRemoval(before: string[], after: string[], anchorId: string, changes: Partial<Removal> = {}): Removal {
    return { graphBefore: buildGraph(before), graphAfter: buildGraph(after), anchorId, phoneWalkIds: [], isDrawn: drawsEveryBlock, ...changes };
}

const CHAIN = ['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A --> B_B', '  B_B --> B_C'];

test('test_the_parent_of_the_removed_block_is_selected', () => {
    const removal = buildRemoval(CHAIN, ['  B_A["A"]', '  B_C["C"]', '  B_A --> B_C'], 'B_B');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_A');
});

test('test_the_block_before_the_removed_block_on_the_phone_path_wins', () => {
    const removal = buildRemoval(TWO_PARENTS, TWO_PARENTS_WITHOUT_X, 'B_X', { phoneWalkIds: ['B_SECOND', 'B_X'] });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_SECOND');
});

test('test_the_first_parent_in_the_text_wins_when_the_block_is_not_on_the_phone_path', () => {
    const removal = buildRemoval(TWO_PARENTS, TWO_PARENTS_WITHOUT_X, 'B_X', { phoneWalkIds: ['B_SECOND'] });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_FIRST');
});

test('test_the_child_is_selected_when_there_is_no_parent', () => {
    const removal = buildRemoval(CHAIN, ['  B_B["B"]', '  B_C["C"]', '  B_B --> B_C'], 'B_A');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_B');
});

test('test_the_first_child_in_the_text_is_selected_when_there_is_no_parent', () => {
    const before = ['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A --> B_C', '  B_A --> B_B'];
    const removal = buildRemoval(before, ['  B_B["B"]', '  B_C["C"]'], 'B_A');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_C');
});

const START_QUESTION = ['  Q_ASK{"Ask"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', '  B_YES["Yes end"]', '  B_NO["No end"]', '  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES', '  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO'];

test('test_the_kept_successor_is_selected_after_a_start_question_is_removed', () => {
    const removal = buildRemoval(START_QUESTION, ['  B_YES["Yes end"]', '  B_NO["No end"]'], 'Q_ASK', { keptChildId: 'Q_CHOICE_ASK_NO' });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_NO');
});

test('test_nothing_is_selected_when_there_is_no_parent_and_no_child', () => {
    const removal = buildRemoval(['  B_A["A"]', '  B_B["B"]'], ['  B_B["B"]'], 'B_A');
    assert.equal(findBlockToSelectAfterRemoval(removal), null);
});

// With no arrows, the phone path lists every block in text order.
test('test_a_block_before_on_the_phone_path_with_no_arrow_is_not_a_parent', () => {
    const removal = buildRemoval(['  B_A["A"]', '  B_B["B"]'], ['  B_A["A"]'], 'B_B', { phoneWalkIds: ['B_A', 'B_B'] });
    assert.equal(findBlockToSelectAfterRemoval(removal), null);
});

test('test_a_removed_parent_sends_the_selection_up_to_the_next_parent', () => {
    const removal = buildRemoval(CHAIN, ['  B_A["A"]'], 'B_C');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_A');
});

test('test_a_block_that_stays_is_selected_itself', () => {
    const removal = buildRemoval(START_QUESTION, ['  Q_ASK{"Ask"}', '  B_YES["Yes end"]', '  B_NO["No end"]'], 'Q_ASK');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'Q_ASK');
});

test('test_a_parent_that_is_not_drawn_sends_the_selection_up_to_a_drawn_parent', () => {
    const removal = buildRemoval(CHAIN, ['  B_A["A"]', '  B_B["B"]'], 'B_C', { isDrawn: (id) => id !== 'B_B' });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_A');
});

test('test_nothing_is_selected_when_no_parent_is_drawn', () => {
    const removal = buildRemoval(CHAIN, ['  B_A["A"]', '  B_B["B"]'], 'B_C', { isDrawn: () => false });
    assert.equal(findBlockToSelectAfterRemoval(removal), null);
});

test('test_the_search_for_a_parent_ends_in_a_loop', () => {
    const before = ['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A --> B_B', '  B_B --> B_A', '  B_B --> B_C'];
    const removal = buildRemoval(before, ['  B_C["C"]'], 'B_B');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_C');
});
