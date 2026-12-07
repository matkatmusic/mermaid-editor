import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../../tests/editor-helpers.ts";

function getTwoBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

async function executeAlignButtonClick(attribute: string, value: string) {
    await executeExpression(`document.querySelector('#nodeAlignRow button[data-${attribute}="${value}"]').click()`);
    await executeExpression('window.editorActionPromise');
}

async function assertSetNodeJustificationWritesTheJustificationIntoTheSource() {
    // Scenario: clicking a justification button writes that justification for the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // select block A, then click Justify right.
    await selectEditorNode('B_A');
    await executeAlignButtonClick('justification', 'right');
    // the source holds the right justification for B_A.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('right'));
}

async function assertSetNodeJustificationKeepsTheStoredAlignment() {
    // Scenario: changing the justification does not change the stored alignment.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // select block A, set the alignment to top, then set the justification to right.
    await selectEditorNode('B_A');
    await executeAlignButtonClick('alignment', 'top');
    await executeAlignButtonClick('justification', 'right');
    // the source holds both values.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('right'));
    assert.ok(source.includes('top'));
}

async function assertSetNodeAlignmentWritesTheAlignmentIntoTheSource() {
    // Scenario: clicking an alignment button writes that alignment for the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // select block A, then click Align bottom.
    await selectEditorNode('B_A');
    await executeAlignButtonClick('alignment', 'bottom');
    // the source holds the bottom alignment.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('bottom'));
}

async function assertSetNodeAlignmentWithTheStoredAlignmentLeavesTheSourceUnchanged() {
    // Scenario: clicking the alignment that is already stored does not change the source.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // select block A and click Align center, which is the default.
    await selectEditorNode('B_A');
    const sourceBefore = await executeExpression<string>('codeBox.value');
    await executeAlignButtonClick('alignment', 'center');
    // the source is the same as before.
    const sourceAfter = await executeExpression<string>('codeBox.value');
    assert.equal(sourceAfter, sourceBefore);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_set_node_justification_writes_the_justification_into_the_source', assertSetNodeJustificationWritesTheJustificationIntoTheSource);
    test('test_set_node_justification_keeps_the_stored_alignment', assertSetNodeJustificationKeepsTheStoredAlignment);
    test('test_set_node_alignment_writes_the_alignment_into_the_source', assertSetNodeAlignmentWritesTheAlignmentIntoTheSource);
    test('test_set_node_alignment_with_the_stored_alignment_leaves_the_source_unchanged', assertSetNodeAlignmentWithTheStoredAlignmentLeavesTheSourceUnchanged);
}

if (import.meta.main) {
    main();
}
