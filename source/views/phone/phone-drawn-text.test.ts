import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPhoneDrawnText } from './phone-drawn-text.ts';

function createFakeNodeEl(innerText: string, isRevert: boolean, spanText: string | null): HTMLElement {
    const fakeNodeEl = {
        innerText,
        hasAttribute: (name: string) => isRevert && name === 'data-revert',
        querySelector: () => (spanText === null ? null : { innerText: spanText }),
    };
    return fakeNodeEl as unknown as HTMLElement;
}

function assertReadPhoneDrawnTextRemovesTheRevertArrow(): void {
    // Scenario: a declined choice starts with an arrow that is not block text.
    const nodeEl = createFakeNodeEl('↺ go back', true, null);
    assert.equal(readPhoneDrawnText(nodeEl), 'go back');
}
test('test_readPhoneDrawnText_removes_the_revert_arrow', assertReadPhoneDrawnTextRemovesTheRevertArrow);

function assertReadPhoneDrawnTextReadsTheSpanText(): void {
    // Scenario: a block keeps its text in a span, so the node name row is skipped.
    const nodeEl = createFakeNodeEl('name block text', false, 'block text');
    assert.equal(readPhoneDrawnText(nodeEl), 'block text');
}
test('test_readPhoneDrawnText_reads_the_span_text', assertReadPhoneDrawnTextReadsTheSpanText);

function assertReadPhoneDrawnTextReadsTheNodeTextWithoutASpan(): void {
    // Scenario: a node with no span gives its own text.
    const nodeEl = createFakeNodeEl('plain text', false, null);
    assert.equal(readPhoneDrawnText(nodeEl), 'plain text');
}
test('test_readPhoneDrawnText_reads_the_node_text_without_a_span', assertReadPhoneDrawnTextReadsTheNodeTextWithoutASpan);
