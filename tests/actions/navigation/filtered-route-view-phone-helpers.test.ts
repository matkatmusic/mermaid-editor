import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { SECOND_DECISION_SOURCE, TWO_START_SOURCE, loadFullDiagram, readJson, readPhoneIds } from './filtered-route-view-phone-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

test('test_second_decision_source_adds_the_second_decision_after_the_no_answer', () => {
    assert.ok(SECOND_DECISION_SOURCE.includes('B_NO --> Q_SECOND'));
});

test('test_two_start_source_adds_a_second_start_block', () => {
    assert.ok(TWO_START_SOURCE.includes('B_OTHER --> Q_ASK'));
});

test('test_read_json_returns_the_parsed_value_of_a_page_expression', async () => {
    await loadFullDiagram();
    assert.deepEqual(await readJson<number[]>('[1, 2, 3]'), [1, 2, 3]);
});

test('test_read_phone_ids_returns_an_empty_list_when_no_phone_element_matches', async () => {
    await loadFullDiagram();
    assert.deepEqual(await readPhoneIds('[data-no-such-attribute]'), []);
});
