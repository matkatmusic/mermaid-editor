import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getNodeLabel } from './graphSliceNodeLabel.ts';

function assertLabelIsTheTextInsideTheBrackets(): void {
    const source = 'flowchart TD\n    A["Start here"]\n    B{"Pick one"}';
    assert.equal(getNodeLabel('B', source), 'Pick one');
}
test('test_label_is_the_text_inside_the_brackets', assertLabelIsTheTextInsideTheBrackets);

function assertLabelFallsBackToTheIdWhenNoLineDeclaresIt(): void {
    assert.equal(getNodeLabel('Z', 'flowchart TD\n    A["Start here"]'), 'Z');
}
test('test_label_falls_back_to_the_id_when_no_line_declares_it', assertLabelFallsBackToTheIdWhenNoLineDeclaresIt);
