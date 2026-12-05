import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../../tests/editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_BLOCKS = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';

async function clickAlignButton(attribute: string, value: string) {
    await executeExpression(`document.querySelector('#nodeAlignRow button[data-${attribute}="${value}"]').click()`);
    await executeExpression('window.editorActionPromise');
}

test('test_set_node_justification_writes_the_justification_into_the_source', async () => {
    // Scenario: clicking a justification button writes that justification for the selected block.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    // select block A, then click Justify right.
    await selectEditorNode('B_A');
    await clickAlignButton('justification', 'right');
    // the source holds the right justification for B_A.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('right'));
});

test('test_set_node_justification_keeps_the_stored_alignment', async () => {
    // Scenario: changing the justification does not change the stored alignment.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    // select block A, set the alignment to top, then set the justification to right.
    await selectEditorNode('B_A');
    await clickAlignButton('alignment', 'top');
    await clickAlignButton('justification', 'right');
    // the source holds both values.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('right'));
    assert.ok(source.includes('top'));
});

test('test_set_node_alignment_writes_the_alignment_into_the_source', async () => {
    // Scenario: clicking an alignment button writes that alignment for the selected block.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    // select block A, then click Align bottom.
    await selectEditorNode('B_A');
    await clickAlignButton('alignment', 'bottom');
    // the source holds the bottom alignment.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('bottom'));
});

test('test_set_node_alignment_with_the_stored_alignment_leaves_the_source_unchanged', async () => {
    // Scenario: clicking the alignment that is already stored does not change the source.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    // select block A and click Align center, which is the default.
    await selectEditorNode('B_A');
    const sourceBefore = await executeExpression<string>('codeBox.value');
    await clickAlignButton('alignment', 'center');
    // the source is the same as before.
    const sourceAfter = await executeExpression<string>('codeBox.value');
    assert.equal(sourceAfter, sourceBefore);
});
