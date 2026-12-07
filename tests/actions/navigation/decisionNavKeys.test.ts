import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getThreeBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

function getTwoDecisionsSource(): string {
    return 'flowchart TD\n  Q_ONE{"One"}\n  Q_TWO{"Two"}\n  Q_ONE --> Q_TWO';
}

async function resetKeyTest(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    await executeExpression("selectEditorNode(null); currentDecisionId = null");
}

async function assertArrowDownSelectsTheNodeTheSelectedNodeLeadsTo() {
    // Scenario: with B_A selected, the Arrow Down key selects B_B.
    await resetKeyTest(getThreeBlocksSource());
    await dispatchMouseClickOnNode("B_A");
    await dispatchKeyPress(KeyName.ArrowDown);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_B");
}

async function assertGreaterThanKeySelectsTheNextDecision() {
    // Scenario: with nothing selected, the > key selects the second decision, as the next decision button does.
    await resetKeyTest(getTwoDecisionsSource());
    await dispatchKeyPress(KeyName.GreaterThan, Modifier.Shift);
    assert.equal(await executeExpression("selectedEditorNodeId"), "Q_TWO");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_arrow_down_selects_the_node_the_selected_node_leads_to", assertArrowDownSelectsTheNodeTheSelectedNodeLeadsTo);
    test("test_greater_than_key_selects_the_next_decision", assertGreaterThanKeySelectsTheNextDecision);
}

if (import.meta.main) {
    main();
}
