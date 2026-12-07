/* eslint-disable check-file/filename-naming-convention -- the filename matches the filtered-route-view-phone-helpers.ts naming of the sibling files, and a rename would edit files outside this job */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { getSecondDecisionSource, getTwoStartSource, loadFullDiagram, readJson, readPhoneIds } from './filtered-route-view-phone-helpers.ts';

function assertSecondDecisionSourceAddsSecondDecisionAfterNoAnswer() {
    assert.ok(getSecondDecisionSource().includes('B_NO --> Q_SECOND'));
}

function assertTwoStartSourceAddsSecondStartBlock() {
    assert.ok(getTwoStartSource().includes('B_OTHER --> Q_ASK'));
}

async function assertReadJsonReturnsParsedValueOfPageExpression() {
    await loadFullDiagram();
    assert.deepEqual(await readJson<number[]>('[1, 2, 3]'), [1, 2, 3]);
}

async function assertReadPhoneIdsReturnsEmptyListWhenNoPhoneElementMatches() {
    await loadFullDiagram();
    assert.deepEqual(await readPhoneIds('[data-no-such-attribute]'), []);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_second_decision_source_adds_the_second_decision_after_the_no_answer', assertSecondDecisionSourceAddsSecondDecisionAfterNoAnswer);
    test('test_two_start_source_adds_a_second_start_block', assertTwoStartSourceAddsSecondStartBlock);
    test('test_read_json_returns_the_parsed_value_of_a_page_expression', assertReadJsonReturnsParsedValueOfPageExpression);
    test('test_read_phone_ids_returns_an_empty_list_when_no_phone_element_matches', assertReadPhoneIdsReturnsEmptyListWhenNoPhoneElementMatches);
}

if (import.meta.main) {
    main();
}
