import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { triggerInspectorAction, readInspectorFocus } from "../../../tests/inspectorHelpers.ts";

async function test_add_choice_on_decision_adds_a_new_choice_and_selects_it(): Promise<void> {
    // Scenario: a decision gets a second choice from the add-choice button.
    // Steps: the source holds one decision with one choice.
    const fixture = 'flowchart TD\n  Q_A{{"A?"}}\n  Q_CHOICE_A_Y["Yes"]\n  Q_A --> Q_CHOICE_A_Y';
    await resetEditorFixture();
    await setEditorSource(fixture);
    // click the decision, then click the add-choice button.
    await dispatchNodeClick('Q_A');
    await triggerInspectorAction('add-choice');
    // the source has the new choice, linked from the decision.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_CHOICE_A_NEW["New choice"]'));
    assert.ok(source.includes('Q_A --> Q_CHOICE_A_NEW'));
    // the new choice is the selected node.
    assert.equal((await readInspectorFocus()).selectedId, 'Q_CHOICE_A_NEW');
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_add_choice_on_decision_adds_a_new_choice_and_selects_it', test_add_choice_on_decision_adds_a_new_choice_and_selects_it);
}

if (import.meta.main) {
    main();
}
