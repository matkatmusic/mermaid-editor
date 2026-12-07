import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { triggerInspectorAction, readInspectorFocus } from "../../../tests/inspectorHelpers.ts";

async function assertInsertDecisionAfterBlockAddsADecisionAndSelectsIt() {
    // Scenario: the insert-decision-after button puts a new decision between a block and its destination.
    // Steps: the source holds two blocks joined by one arrow.
    const fixture = 'flowchart TD\n  B_START["Start"]\n  B_END["End"]\n  B_START --> B_END';
    await resetEditorFixture();
    await setEditorSource(fixture);
    // click the first block, then click the insert-decision-after button.
    await dispatchNodeClick('B_START');
    await triggerInspectorAction('insert-decision-after');
    // the source has the new decision, linked from the first block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('B_START --> Q_NEW_1'));
    // the old destination now follows the new Yes choice.
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y --> B_END'));
    // the new decision is the selected node.
    assert.equal((await readInspectorFocus()).selectedId, 'Q_NEW_1');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_decision_after_block_adds_a_decision_and_selects_it', assertInsertDecisionAfterBlockAddsADecisionAndSelectsIt);
}

if (import.meta.main) {
    main();
}
