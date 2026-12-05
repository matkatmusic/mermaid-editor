import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { findBlockToSelectAfterRemoval, type Removal } from './removal-selection.ts';

function buildGraph(lines: string[]) {
    return parseEditorGraph(['flowchart TD', ...lines].join('\n')).graph;
}

function isEveryBlockDrawn() {
    return true;
}

function isNoBlockDrawn() {
    return false;
}

function isBlockOtherThanB(id: string) {
    return id !== 'B_B';
}

// B_X has two parents; the text lists B_FIRST before B_SECOND.
function getTwoParents() {
    return ['  B_FIRST["First"]', '  B_SECOND["Second"]', '  B_X["X"]', '  B_FIRST --> B_X', '  B_SECOND --> B_X'];
}

function getTwoParentsWithoutX() {
    return ['  B_FIRST["First"]', '  B_SECOND["Second"]'];
}

function buildRemoval(before: string[], after: string[], anchorId: string, changes: Partial<Removal> = {}): Removal {
    return { graphBefore: buildGraph(before), graphAfter: buildGraph(after), anchorId, phoneWalkIds: [], isDrawn: isEveryBlockDrawn, ...changes };
}

function getChain() {
    return ['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A --> B_B', '  B_B --> B_C'];
}

function assertTheParentOfTheRemovedBlockIsSelected() {
    const removal = buildRemoval(getChain(), ['  B_A["A"]', '  B_C["C"]', '  B_A --> B_C'], 'B_B');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_A');
}

function assertTheBlockBeforeTheRemovedBlockOnThePhonePathWins() {
    const removal = buildRemoval(getTwoParents(), getTwoParentsWithoutX(), 'B_X', { phoneWalkIds: ['B_SECOND', 'B_X'] });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_SECOND');
}

function assertTheFirstParentInTheTextWinsWhenTheBlockIsNotOnThePhonePath() {
    const removal = buildRemoval(getTwoParents(), getTwoParentsWithoutX(), 'B_X', { phoneWalkIds: ['B_SECOND'] });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_FIRST');
}

function assertTheChildIsSelectedWhenThereIsNoParent() {
    const removal = buildRemoval(getChain(), ['  B_B["B"]', '  B_C["C"]', '  B_B --> B_C'], 'B_A');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_B');
}

function assertTheFirstChildInTheTextIsSelectedWhenThereIsNoParent() {
    const before = ['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A --> B_C', '  B_A --> B_B'];
    const removal = buildRemoval(before, ['  B_B["B"]', '  B_C["C"]'], 'B_A');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_C');
}

function getStartQuestion() {
    return ['  Q_ASK{"Ask"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', '  B_YES["Yes end"]', '  B_NO["No end"]', '  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES', '  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO'];
}

function assertTheKeptSuccessorIsSelectedAfterAStartQuestionIsRemoved() {
    const removal = buildRemoval(getStartQuestion(), ['  B_YES["Yes end"]', '  B_NO["No end"]'], 'Q_ASK', { keptChildId: 'Q_CHOICE_ASK_NO' });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_NO');
}

function assertNothingIsSelectedWhenThereIsNoParentAndNoChild() {
    const removal = buildRemoval(['  B_A["A"]', '  B_B["B"]'], ['  B_B["B"]'], 'B_A');
    assert.equal(findBlockToSelectAfterRemoval(removal), null);
}

// With no arrows, the phone path lists every block in text order.
function assertABlockBeforeOnThePhonePathWithNoArrowIsNotAParent() {
    const removal = buildRemoval(['  B_A["A"]', '  B_B["B"]'], ['  B_A["A"]'], 'B_B', { phoneWalkIds: ['B_A', 'B_B'] });
    assert.equal(findBlockToSelectAfterRemoval(removal), null);
}

function assertARemovedParentSendsTheSelectionUpToTheNextParent() {
    const removal = buildRemoval(getChain(), ['  B_A["A"]'], 'B_C');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_A');
}

function assertABlockThatStaysIsSelectedItself() {
    const removal = buildRemoval(getStartQuestion(), ['  Q_ASK{"Ask"}', '  B_YES["Yes end"]', '  B_NO["No end"]'], 'Q_ASK');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'Q_ASK');
}

function assertAParentThatIsNotDrawnSendsTheSelectionUpToADrawnParent() {
    const removal = buildRemoval(getChain(), ['  B_A["A"]', '  B_B["B"]'], 'B_C', { isDrawn: isBlockOtherThanB });
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_A');
}

function assertNothingIsSelectedWhenNoParentIsDrawn() {
    const removal = buildRemoval(getChain(), ['  B_A["A"]', '  B_B["B"]'], 'B_C', { isDrawn: isNoBlockDrawn });
    assert.equal(findBlockToSelectAfterRemoval(removal), null);
}

function assertTheSearchForAParentEndsInALoop() {
    const before = ['  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_A --> B_B', '  B_B --> B_A', '  B_B --> B_C'];
    const removal = buildRemoval(before, ['  B_C["C"]'], 'B_B');
    assert.equal(findBlockToSelectAfterRemoval(removal), 'B_C');
}

test('test_the_parent_of_the_removed_block_is_selected', assertTheParentOfTheRemovedBlockIsSelected);
test('test_the_block_before_the_removed_block_on_the_phone_path_wins', assertTheBlockBeforeTheRemovedBlockOnThePhonePathWins);
test('test_the_first_parent_in_the_text_wins_when_the_block_is_not_on_the_phone_path', assertTheFirstParentInTheTextWinsWhenTheBlockIsNotOnThePhonePath);
test('test_the_child_is_selected_when_there_is_no_parent', assertTheChildIsSelectedWhenThereIsNoParent);
test('test_the_first_child_in_the_text_is_selected_when_there_is_no_parent', assertTheFirstChildInTheTextIsSelectedWhenThereIsNoParent);
test('test_the_kept_successor_is_selected_after_a_start_question_is_removed', assertTheKeptSuccessorIsSelectedAfterAStartQuestionIsRemoved);
test('test_nothing_is_selected_when_there_is_no_parent_and_no_child', assertNothingIsSelectedWhenThereIsNoParentAndNoChild);
test('test_a_block_before_on_the_phone_path_with_no_arrow_is_not_a_parent', assertABlockBeforeOnThePhonePathWithNoArrowIsNotAParent);
test('test_a_removed_parent_sends_the_selection_up_to_the_next_parent', assertARemovedParentSendsTheSelectionUpToTheNextParent);
test('test_a_block_that_stays_is_selected_itself', assertABlockThatStaysIsSelectedItself);
test('test_a_parent_that_is_not_drawn_sends_the_selection_up_to_a_drawn_parent', assertAParentThatIsNotDrawnSendsTheSelectionUpToADrawnParent);
test('test_nothing_is_selected_when_no_parent_is_drawn', assertNothingIsSelectedWhenNoParentIsDrawn);
test('test_the_search_for_a_parent_ends_in_a_loop', assertTheSearchForAParentEndsInALoop);
