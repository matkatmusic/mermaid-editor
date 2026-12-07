import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getTwoBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

function getSubgraphSource(): string {
    return 'flowchart TD\n  subgraph S_ONE [Old title]\n    B_A["A"]\n  end';
}

async function dispatchEnterInNodeTextField(text: string) {
    await executeExpression(`(() => {
        const input = document.getElementById('nodeTextInput');
        input.value = ${JSON.stringify(text)};
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    })()`);
    await executeExpression('window.editorActionPromise');
}

async function assertUpdateNodeTextWritesNewLabelIntoSource() {
    // Scenario: pressing Enter in the text field changes the label of the selected block.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // click block A, then type a new label and press Enter.
    await dispatchNodeClick('B_A');
    await dispatchEnterInNodeTextField('New A');
    // the source has the new label for B_A and keeps B_B.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A["New A"]'));
    assert.ok(source.includes('B_B["B"]'));
}

async function assertUpdateNodeTextWithSameLabelLeavesSourceUnchanged() {
    // Scenario: pressing Enter with the old label does not change the source.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    await dispatchNodeClick('B_A');
    const sourceBefore = await executeExpression<string>('codeBox.value');
    await dispatchEnterInNodeTextField('A');
    // the source is the same as before.
    const sourceAfter = await executeExpression<string>('codeBox.value');
    assert.equal(sourceAfter, sourceBefore);
}

async function assertUpdateNodeTextWritesNewTitleOfSubgraph() {
    // Scenario: pressing Enter in the text field changes the title of the selected subgraph.
    await resetEditorFixture();
    await setEditorSource(getSubgraphSource());
    // select the subgraph, then type a new title and press Enter.
    await executeExpression("window.selectEditorNode(null, 'S_ONE')");
    await dispatchEnterInNodeTextField('New title');
    // the source has the new title.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('subgraph SG_S_ONE [New title]'));
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_update_node_text_writes_the_new_label_into_the_source', assertUpdateNodeTextWritesNewLabelIntoSource);
    test('test_update_node_text_with_same_label_leaves_the_source_unchanged', assertUpdateNodeTextWithSameLabelLeavesSourceUnchanged);
    test('test_update_node_text_writes_the_new_title_of_a_subgraph', assertUpdateNodeTextWritesNewTitleOfSubgraph);
}

if (import.meta.main) {
    main();
}
