import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseJsonStringArray } from './filtered-route-view-downstream-helpers.ts';

function assertParseJsonStringArrayReturnsTheListOfStrings() {
    // Action: parse a JSON text that holds two ids.
    const parsedIds = parseJsonStringArray('["B_START","Q_ASK"]');
    // Check: the result is the same list of ids.
    assert.deepEqual(parsedIds, ['B_START', 'Q_ASK']);
}

test('test_parse_json_string_array_returns_the_list_of_strings_in_the_json_text', assertParseJsonStringArrayReturnsTheListOfStrings);
