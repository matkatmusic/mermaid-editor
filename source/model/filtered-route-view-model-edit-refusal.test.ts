import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findViewEditRefusal } from './filtered-route-view-model.ts';
import type { FilteredRouteView, ViewEdit } from './filtered-route-view-model.ts';
import { parseEditorGraph } from './editor-graph-parse.ts';

function getRuleGraphNodeLines() {
    return [
        'flowchart TD',
        '  B_START["Start"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_YES["Yes block"]',
        '  B_NO["No block"]',
        '  B_END["End"]',
    ];
}

function getRuleGraphEdgeLines() {
    return [
        '  B_START --> Q_ASK',
        '  Q_ASK --> Q_CHOICE_ASK_YES',
        '  Q_ASK --> Q_CHOICE_ASK_NO',
        '  Q_CHOICE_ASK_YES --> B_YES',
        '  Q_CHOICE_ASK_NO --> B_NO',
        '  B_YES --> B_END',
        '  B_NO --> B_END',
    ];
}

function getRuleGraph() {
    const { graph } = parseEditorGraph([...getRuleGraphNodeLines(), ...getRuleGraphEdgeLines()].join('\n'));
    return graph;
}

function getYesPath() {
    return ['B_START', 'Q_ASK', 'Q_CHOICE_ASK_YES', 'B_YES', 'B_END'];
}

function getOnePathView(): FilteredRouteView {
    const yesPath = getYesPath();
    return { kind: 'onePath', clickedIds: [], clickHistory: [], startDigit: 0, decisionDigits: {}, pathIds: yesPath, shownNodeIds: yesPath, protectedIds: yesPath };
}

function getDownstreamView(): FilteredRouteView {
    return { kind: 'downstream', clickedIds: ['Q_ASK'], clickHistory: [[]], startDigit: 0, decisionDigits: {}, pathIds: null, shownNodeIds: [], protectedIds: ['B_START', 'Q_ASK'] };
}

function getAllEdits(): ViewEdit[] {
    return ['removeNode', 'removeChoices', 'changeDestination', 'connectNodes', 'addStandaloneBlock', 'addStaticAfter', 'insertStaticAfter', 'addChoice'];
}

function findOnePathRefusal(edit: ViewEdit, nodeId: string | null) {
    return findViewEditRefusal(getOnePathView(), getRuleGraph(), edit, nodeId);
}

function assertRemovingDecisionIsRefusedInView() {
    assert.equal(findOnePathRefusal('removeNode', 'Q_ASK'), 'Show the full diagram to remove a decision.');
}

function assertRemovingLastBlockOfShownPathIsRefused() {
    assert.equal(findOnePathRefusal('removeNode', 'B_END'), 'This is the last block of the path.');
}

function assertRemovingBlockWithNoOutgoingArrowIsRefusedInDownstreamView() {
    assert.equal(findViewEditRefusal(getDownstreamView(), getRuleGraph(), 'removeNode', 'B_END'), 'This is the last block of the path.');
}

function assertRemovingMiddleBlockOfShownPathIsAllowed() {
    assert.equal(findOnePathRefusal('removeNode', 'B_YES'), null);
}

function assertRemovingChoiceOnShownPathIsRefused() {
    assert.equal(findOnePathRefusal('removeNode', 'Q_CHOICE_ASK_YES'), 'This choice is on the shown path.');
}

function assertRemovingChoiceOffShownPathIsAllowed() {
    assert.equal(findOnePathRefusal('removeNode', 'Q_CHOICE_ASK_NO'), null);
}

function assertRemoveChoicesIsRefusedInView() {
    assert.equal(findOnePathRefusal('removeChoices', 'Q_ASK'), 'Show the full diagram to make this change.');
}

function assertAddChoiceIsRefusedInOnePathView() {
    assert.equal(findOnePathRefusal('addChoice', 'Q_ASK'), 'Show the full diagram to add a choice.');
}

function assertAddChoiceIsAllowedInDownstreamView() {
    assert.equal(findViewEditRefusal(getDownstreamView(), getRuleGraph(), 'addChoice', 'Q_ASK'), null);
}

function assertInsertStaticAfterIsAllowedOnChoiceOnShownPath() {
    assert.equal(findOnePathRefusal('insertStaticAfter', 'Q_CHOICE_ASK_YES'), null);
}

function assertInsertStaticAfterIsRefusedOnChoiceOffShownPath() {
    assert.equal(findOnePathRefusal('insertStaticAfter', 'Q_CHOICE_ASK_NO'), 'This choice is not on the shown path.');
}

function assertAddStaticAfterIsRefusedInView() {
    assert.equal(findOnePathRefusal('addStaticAfter', 'Q_CHOICE_ASK_YES'), 'Show the full diagram to make this change.');
}

function assertEveryEditIsAllowedWhenNoViewIsOn() {
    for (const edit of getAllEdits())
        assert.equal(findViewEditRefusal(null, getRuleGraph(), edit, 'Q_ASK'), null);
}

function assertEveryEditIsAllowedInDownstreamViewWithNoFilter() {
    const view: FilteredRouteView = { ...getDownstreamView(), clickedIds: [], clickHistory: [], protectedIds: [] };
    for (const edit of getAllEdits())
        assert.equal(findViewEditRefusal(view, getRuleGraph(), edit, 'Q_ASK'), null);
}

test('test_removing_a_decision_is_refused_in_a_view', assertRemovingDecisionIsRefusedInView);
test('test_removing_the_last_block_of_the_shown_path_is_refused', assertRemovingLastBlockOfShownPathIsRefused);
test('test_removing_a_block_with_no_outgoing_arrow_is_refused_in_the_downstream_view', assertRemovingBlockWithNoOutgoingArrowIsRefusedInDownstreamView);
test('test_removing_a_middle_block_of_the_shown_path_is_allowed', assertRemovingMiddleBlockOfShownPathIsAllowed);
test('test_removing_a_choice_on_the_shown_path_is_refused', assertRemovingChoiceOnShownPathIsRefused);
test('test_removing_a_choice_off_the_shown_path_is_allowed', assertRemovingChoiceOffShownPathIsAllowed);
test('test_remove_choices_is_refused_in_a_view', assertRemoveChoicesIsRefusedInView);
test('test_add_choice_is_refused_in_the_one_path_view', assertAddChoiceIsRefusedInOnePathView);
test('test_add_choice_is_allowed_in_the_downstream_view', assertAddChoiceIsAllowedInDownstreamView);
test('test_insert_static_after_is_allowed_on_a_choice_on_the_shown_path', assertInsertStaticAfterIsAllowedOnChoiceOnShownPath);
test('test_insert_static_after_is_refused_on_a_choice_off_the_shown_path', assertInsertStaticAfterIsRefusedOnChoiceOffShownPath);
test('test_add_static_after_is_refused_in_a_view', assertAddStaticAfterIsRefusedInView);
test('test_every_edit_is_allowed_when_no_view_is_on', assertEveryEditIsAllowedWhenNoViewIsOn);
test('test_every_edit_is_allowed_in_the_downstream_view_with_no_filter', assertEveryEditIsAllowedInDownstreamViewWithNoFilter);
