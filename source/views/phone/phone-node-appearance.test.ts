import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPhoneNodeAppearance, refreshPhoneClassIndex } from './phone-node-appearance.ts';
import { parseEditorGraph } from '../../model/editor-graph-parse.ts';

function assertNodeWithNoClassGetsStripeStyleAndCentredText(): void {
    // Scenario: with no class lines, the node shows the stripe style.
    const source = 'flowchart TD\n  B_ONE["One"]';
    const { graph } = parseEditorGraph(source);
    refreshPhoneClassIndex(source);
    const { boxStyle } = getPhoneNodeAppearance(graph.nodes.get('B_ONE')!, graph);
    assert.ok(boxStyle.startsWith('background:repeating-linear-gradient'));
    assert.ok(boxStyle.endsWith(';text-align:center'));
}

function assertNodeWithClassGetsFillAndStrokeOfClass(): void {
    // Scenario: the class definition gives the box its fill and its border.
    const source = 'flowchart TD\n  B_ONE["One"]\n  classDef blue fill:#00f,stroke:#008\n  class B_ONE blue';
    const { graph } = parseEditorGraph(source);
    refreshPhoneClassIndex(source);
    const { boxStyle } = getPhoneNodeAppearance(graph.nodes.get('B_ONE')!, graph);
    assert.ok(boxStyle.startsWith('background:#00f;border:2px solid #008'));
}

test('test_a_node_with_no_class_gets_the_stripe_style_and_centred_text', assertNodeWithNoClassGetsStripeStyleAndCentredText);

test('test_a_node_with_a_class_gets_the_fill_and_stroke_of_the_class', assertNodeWithClassGetsFillAndStrokeOfClass);
