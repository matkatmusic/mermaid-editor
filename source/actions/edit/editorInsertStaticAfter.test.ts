import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { selectDestination, triggerInspectorAction, readInspectorFocus } from "../../../tests/inspectorHelpers.ts";

function getTwoBlocksSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  B_END["End"]\n  B_START --> B_END';
}

async function insertStaticAfterNodePutsANewBlockBetweenABlockAndItsDestination() {
    // Scenario: the insert-static-after button puts a new block between a block and its destination.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // click the first block, then click the insert-static-after button.
    await dispatchNodeClick('B_START');
    await triggerInspectorAction('insert-static-after');
    // the source links the first block to the new block, and the new block to the old destination.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_START --> B_NEW_1'));
    assert.ok(source.includes('B_NEW_1 --> B_END'));
    // the new block is the selected node.
    assert.equal((await readInspectorFocus()).selectedId, 'B_NEW_1');
}

async function createStaticAfterAddsANewBlockAfterTheSelectedBlock() {
    // Scenario: choosing the new-static destination adds a new block after the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // click the first block, then choose the new-static destination.
    await dispatchNodeClick('B_START');
    await selectDestination('new-static');
    // the source has the new block, linked from the first block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_NEW_1'));
    assert.ok(source.includes('B_START --> B_NEW_1'));
    // the new block is the selected node.
    assert.equal((await readInspectorFocus()).selectedId, 'B_NEW_1');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_static_after_node_puts_a_new_block_between_a_block_and_its_destination', insertStaticAfterNodePutsANewBlockBetweenABlockAndItsDestination);
    test('test_create_static_after_adds_a_new_block_after_the_selected_block', createStaticAfterAddsANewBlockAfterTheSelectedBlock);
}

if (import.meta.main) {
    main();
}
