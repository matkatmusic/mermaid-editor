import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { selectDestination } from "../../../tests/inspectorHelpers.ts";

function getThreeBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

async function assertApplyDestinationReplacesTheOutgoingEdgeOfTheSelectedBlock(): Promise<void> {
    // Scenario: choosing another destination moves the arrow of the selected block.
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    await dispatchNodeClick('B_A');
    // choose B_C as the destination of B_A.
    await selectDestination('B_C');
    // the source has the new arrow and no longer has the old arrow.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> B_C'));
    assert.ok(!source.includes('B_A --> B_B'));
}

async function assertApplyDestinationTerminalRemovesTheOutgoingEdge(): Promise<void> {
    // Scenario: choosing the terminal destination removes the arrow of the selected block.
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    await dispatchNodeClick('B_A');
    // choose the empty destination, which means terminal.
    await selectDestination('');
    // the arrow from B_A is gone and the other arrow stays.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(!source.includes('B_A --> B_B'));
    assert.ok(source.includes('B_B --> B_C'));
}

async function assertApplyDestinationLeavesTheSourceUnchangedWhenTheDestinationIsTheCurrentOne(): Promise<void> {
    // Scenario: choosing the destination that the block already has changes nothing.
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    await dispatchNodeClick('B_A');
    const before = await executeExpression<string>('codeBox.value');
    // choose B_B, the current destination of B_A.
    await selectDestination('B_B');
    // the source is the same text.
    assert.equal(await executeExpression<string>('codeBox.value'), before);
}

async function assertApplyDestinationNewStaticAddsAStaticBlockAfterTheSelectedBlock(): Promise<void> {
    // Scenario: choosing "new static block" inserts a new block after the selected block.
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    await dispatchNodeClick('B_A');
    // choose the new static block destination.
    await selectDestination('new-static');
    // B_A now points to a new block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> B_NEW_1'));
}

async function assertApplyDestinationSavesChangedNodeTextBeforeTheDestinationChange(): Promise<void> {
    // Scenario: text typed in the inspector is saved when the destination changes.
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    await dispatchNodeClick('B_A');
    // type new text into the text input, then choose B_C.
    await executeExpression("document.getElementById('nodeTextInput').value = 'Renamed A'");
    await selectDestination('B_C');
    // the source has the new text and the new arrow.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A["Renamed A"]'));
    assert.ok(source.includes('B_A --> B_C'));
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_apply_destination_replaces_the_outgoing_edge_of_the_selected_block', assertApplyDestinationReplacesTheOutgoingEdgeOfTheSelectedBlock);
    test('test_apply_destination_terminal_removes_the_outgoing_edge', assertApplyDestinationTerminalRemovesTheOutgoingEdge);
    test('test_apply_destination_leaves_the_source_unchanged_when_the_destination_is_the_current_one', assertApplyDestinationLeavesTheSourceUnchangedWhenTheDestinationIsTheCurrentOne);
    test('test_apply_destination_new_static_adds_a_static_block_after_the_selected_block', assertApplyDestinationNewStaticAddsAStaticBlockAfterTheSelectedBlock);
    test('test_apply_destination_saves_changed_node_text_before_the_destination_change', assertApplyDestinationSavesChangedNodeTextBeforeTheDestinationChange);
}

if (import.meta.main) {
    main();
}
